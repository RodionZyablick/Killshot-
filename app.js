import { world } from './model.js';
import { lightScene } from './lightweight.js';
import { lightPen } from './trace.js';
import { state, decorate } from './effects.js';
import { drawType } from './type.js';
import { controls } from './controls.js';

const $ = (id) => document.getElementById(id),
  gl = $('gl'),
  art = $('art'),
  c = art.getContext('2d', { alpha: true });
const args = new URLSearchParams(location.search),
  check = args.has('check'),
  capture = args.has('render');
const audio = new Audio(AUDIO);
const file = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const pen = lightPen(audio);
const options = {
  power: 0,
  x: 0,
  y: 0,
  fx: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.2 : 1,
  lyrics: true,
  pen,
};
const ui = controls(audio, options, file);
const engine = $('engine');
$('clear').addEventListener('click', () => (ui.dirty = true));
let scene,
  light,
  usingLight = false,
  w,
  h,
  quality = 1,
  slow = 0,
  generation = 0;
$('sky').style.backgroundImage = 'url(' + SKY + ')';
function resize() {
  const pixels = usingLight ? 840000 : 1680000;
  const ratio =
    check || capture
      ? 1
      : Math.min(devicePixelRatio || 1, 2, Math.sqrt(pixels / (innerHeight * innerWidth)));
  w = art.width = Math.round(innerWidth * ratio);
  h = art.height = Math.round(innerHeight * ratio);
  c.imageSmoothingQuality = 'low';
  quality = Math.min(1, Math.sqrt((innerWidth <= 650 ? 600000 : 1190000) / (w * h)));
  slow = 0;
  ui.resize();
}
function detect() {
  const ctx = gl.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: check || capture,
  });
  if (!ctx) return 'none';
  const debug = ctx.getExtension('WEBGL_debug_renderer_info');
  if (
    debug &&
    /swiftshader|llvmpipe|software renderer|lavapipe/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  )
    return 'cpu';
  return 'gpu';
}
const support = detect();
if (support === 'none') engine.querySelector('[value="gpu"]').disabled = true;
async function switchMode(reason) {
  const current = ++generation;
  const auto = engine.value === 'auto';
  let lean =
    reason === 'lost' ||
    support === 'none' ||
    engine.value === 'light' ||
    (auto && (reason === 'slow' || (support === 'cpu' && !check && !capture)));
  if (!lean && !scene) {
    try {
      scene = await world(gl, MIST, check || capture);
    } catch {
      scene = null;
    }
    if (!scene) lean = true;
  }
  if (lean && !light) light = await lightScene();
  if (current !== generation) return;
  usingLight = lean;
  document.body.dataset.engine = lean ? 'light' : 'webgl';
  $('sky').hidden = !lean;
  gl.hidden = lean;
  $('mode').textContent = lean ? '64 ракурса' : 'WebGL 2';
  resize();
}
engine.onchange = () => switchMode('user');
gl.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  scene = null;
  switchMode('lost');
});
gl.addEventListener('webglcontextrestored', () => switchMode('restore'));
let px = 0,
  py = 0,
  hold = 0;
function draw(s, t, dt) {
  const damping = 1 - Math.exp(-dt * 8);
  px += (options.x - px) * damping;
  py += (options.y - py) * damping;
  hold += (options.power - hold) * damping;
  const e = state(s, t, w, h, px, py, hold, options.fx, s > 0 && s < 28 ? 1 : 0, capture, innerHeight);
  e.light = usingLight;
  e.quality = check || capture ? 1 : quality;
  c.clearRect(0, 0, w, h);
  if (usingLight) light(c, e);
  else scene?.render(e);
  decorate(c, e, usingLight ? null : scene, drawType, options.lyrics);
  pen.render(c, e);
}
async function setup() {
  await Promise.all([
    switchMode('initial'),
    ...['swash', 'display', 'serif', 'goth', 'sans'].map((n) => document.fonts.load('72px ' + n)),
  ]);
  window.addEventListener('resize', resize);
  let t = 0,
    prev = 0,
    last = -1,
    cooldown = 0,
    frames = 0,
    report = 0;
  audio.addEventListener('play', () => {
    frames = 0;
    report = performance.now();
    slow = 0;
  });
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(0.18, (now - prev) / 1000),
      s = audio.ended ? 28 : Math.min(audio.currentTime, 28);
    const idle = (s === 0 || s >= 28) && options.fx > 0;
    const interacting =
      pen.fading ||
      hold > 0.001 ||
      Math.abs(px - options.x) + Math.abs(py - options.y) + Math.abs(hold - options.power) > 0.001;
    if (audio.paused && last === s && !ui.dirty && !interacting && (!idle || dt < 0.031)) return;
    // Adapt model resolution first. Never downsample the lyrics with the model.
    if (!usingLight && !audio.paused && now > cooldown) {
      slow = Math.max(0, slow + (dt > 0.041 ? 1 : -0.5));
      if (slow > 9) {
        const minimum = Math.min(1, Math.sqrt(244000 / (w * h)));
        if (quality > minimum + 0.01) quality = Math.max(minimum, quality * 0.73);
        else if (engine.value === 'auto') switchMode('slow');
        slow = 0;
        cooldown = now + 650;
      }
    }
    if (s > 0 && s < 28) t = s;
    else if (idle) t += dt;
    if (audio.paused && interacting && !idle) t += dt;
    prev = now;
    last = s;
    draw(s, t, dt);
    ui.update(s);
    ui.dirty = false;
    frames++;
    if (now - report >= 900) {
      $('fps').textContent = audio.paused ? '' : Math.round((frames * 1000) / (now - report)) + ' FPS';
      frames = 0;
      report = now;
    }
  }
  window.show = (s) => {
    draw(s, s, 0.05);
    ui.update(s);
  };
  if (capture) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    window.frame = (s, clock = s) => {
      draw(s, clock, 1 / 24);
      ctx.drawImage(gl, 0, 0);
      ctx.drawImage(art, 0, 0);
      return canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
    };
  }
  draw(0, 0, 0);
  ui.update(0);
  $('loading').hidden = true;
  window.ready = true;
  if (!check && !capture) requestAnimationFrame(loop);
}
setup();
