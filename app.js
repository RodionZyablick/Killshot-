import { world } from './model.js';
import { state, decorate, cap } from './effects.js';
import { drawType } from './type.js';
import { controls } from './controls.js';
const $ = (id) => document.getElementById(id),
  gl = $('gl'),
  art = $('art'),
  c = art.getContext('2d', { alpha: true }),
  file = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const args = new URLSearchParams(location.search),
  check = args.has('check'),
  render = args.has('render');
const audio = new Audio(AUDIO);
const options = {
  power: 0,
  x: 0,
  y: 0,
  fx: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.2 : 1,
  lyrics: true,
};
const ui = controls(audio, options, file);
let scene,
  still = new Image(),
  w,
  h,
  dpr = 1,
  quality = 1;
function resize() {
  const maxpix = 2250000;
  dpr =
    check || render
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(maxpix / (innerHeight * innerWidth)));
  w = art.width = Math.round(innerWidth * dpr);
  h = art.height = Math.round(innerHeight * dpr);
  c.imageSmoothingQuality = 'high';
  ui.resize();
}
const fallback = async () => {
  if (FALLBACK) {
    still.src = FALLBACK;
    await still.decode();
    gl.style.background = 'url(' + FALLBACK + ') 50% 44% / auto min(100%,127vw) no-repeat';
    gl.style.maskImage = 'linear-gradient(transparent,#000 30%,#000 62%,transparent)';
  }
};
async function setup() {
  resize();
  let fonts = Promise.all(
    ['swash', 'display', 'serif', 'goth', 'sans'].map((f) => document.fonts.load('72px ' + f)),
  );
  try {
    scene = await world(gl, MIST, check || render);
  } catch (err) {
    console.error(err);
  }
  if (!scene) await fallback();
  await fonts;
  window.addEventListener('resize', resize);
  gl.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    scene = null;
    fallback();
  });
  gl.addEventListener('webglcontextrestored', async () => {
    scene = await world(gl, MIST, check || render);
  });
  let px = 0,
    py = 0,
    hold = 0;
  function draw(s, t, dt) {
    const damping = 1 - Math.exp(-dt * 7.4);
    px += (options.x - px) * damping;
    py += (options.y - py) * damping;
    hold += (options.power - hold) * damping;
    let active = s > 0 && s < 28 ? 1 : 0;
    const e = state(s, t, w, h, px, py, hold, options.fx, active, render);
    if (scene) {
      e.quality = active || hold > 0.04 || Math.abs(px - options.x) > 0.05 ? quality : 1;
      scene.render(e);
    } else {
      let k = Math.max(1, e.zoom) + 0.035 * (Math.abs(px) + Math.abs(py)) + 0.015 * e.pulse;
      gl.style.transform =
        'scale(' +
        k +
        ') translate(' +
        1.8 * px +
        '%,' +
        -1.8 * py +
        '%) rotate(' +
        (e.roll + 0.16) * 20 +
        'deg)';
    }
    decorate(c, e, scene, drawType, options.lyrics);
  }
  let t = 0,
    prev = performance.now(),
    last = -1,
    pausedTime = 0,
    fast = false,
    stall = 0;
  if (scene?.lite && !check && !render) quality = Math.min(1, Math.sqrt(283000 / (w * h)));

  const loop = (now) => {
    requestAnimationFrame(loop);
    let dt = Math.min(0.18, (now - prev) / 1e3),
      s = audio.ended ? 28 : Math.min(audio.currentTime, 28);
    if (document.hidden) return;
    if (audio.paused && now - prev < (scene?.lite ? 75 : 32) && !ui.dirty) return;
    if (!audio.paused && dt > 0.053 && ++stall >= 7) {
      const lowest = Math.min(1, Math.sqrt(210000 / (w * h)));
      quality = Math.max(lowest, quality * 0.8);
      stall = 0;
    }
    if (!audio.paused && s > 0) {
      if (!fast) t = s;
      else t += s - last;
      if (s < last || Math.abs(last - s) > 0.28) t = s;
      fast = true;
    } else {
      if (s === 0 || s === 28) t += dt * (options.fx ? 1 : 0);
      if (s !== last && s > 0 && s < 28) t = s;
      fast = false;
    }
    if (
      last === s &&
      audio.paused &&
      ((s > 0 && s < 28) || !options.fx) &&
      Math.abs(px - options.x) + Math.abs(py - options.y) + Math.abs(hold - options.power) < 0.001 &&
      hold < 0.001 &&
      pausedTime > 0.24 &&
      !ui.dirty
    )
      return;

    pausedTime = last === s ? pausedTime + dt : 0;
    last = s;
    prev = now;
    draw(s, t, dt);
    ui.update(s);
    ui.dirty = false;
  };
  window.show = (s) => {
    draw(s, s, 0.05);
    ui.update(s);
  };
  if (render) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    window.frame = (s) => {
      draw(s, s, 0);
      ctx.drawImage(gl, 0, 0);
      ctx.drawImage(art, 0, 0);
      return canvas.toDataURL('image/jpeg', 0.956).split(',')[1];
    };
  }
  draw(0, 0, 0);
  ui.update(0);
  $('loading').hidden = true;
  window.ready = true;
  if (!check && !render) requestAnimationFrame(loop);
}
setup();
