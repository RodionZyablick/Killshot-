import data from './analysis.json';
import { cap } from './effects.js';
const $ = (id) => document.getElementById(id),
  main = document.querySelector('main');
const time = (s) => '01:' + String(4 + Math.min(28, Math.floor(s + 0.00005))).padStart(2, '0');
function setButton(node, label, key = '') {
  node.title = label + (key ? ' (' + key + ')' : '');
  node.setAttribute('aria-label', label);
}
function change(node, val) {
  node.setAttribute('aria-pressed', String(val));
}
function slider(node, value) {
  node.value = value;
  node.style.setProperty('--v', (value / node.max) * 100 + '%');
}
function notice(message, delay = 1950) {
  clearTimeout(notice.t);
  $('notice').textContent = message;
  $('notice').hidden = false;
  notice.t = setTimeout(() => ($('notice').hidden = true), delay);
}
export function controls(audio, opt, file) {
  const wave = $('wave'),
    c = wave.getContext('2d'),
    seek = $('seek'),
    stage = $('stage'),
    panel = $('panel'),
    volume = $('volume'),
    repeat = $('repeat'),
    hint = document.querySelector('.hint');
  const palettes = [
    '',
    'hue-rotate(-77deg) saturate(1.35)',
    'hue-rotate(186deg) saturate(1.44) brightness(1.25)',
    'grayscale(1) contrast(1.1) brightness(1.27)',
  ];
  let accent = '#ff354b',
    scrubbing = false,
    continued = false,
    timer,
    manual = false,
    timeout,
    playing = false,
    hover = -1;
  let width = 0,
    height = 0,
    dpr = 1,
    steps = [],
    size = 3;
  const obj = { resize, update, dirty: true };
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = wave.width = Math.round(wave.clientWidth * dpr);
    height = wave.height = Math.round(wave.clientHeight * dpr);
    size = (width / dpr < 520 ? 3.15 : 4) * dpr;
    const count = Math.floor(width / size);
    steps = [];
    for (let i = 0; i < count; i++) {
      const j = Math.floor((i * data.wave.length) / count),
        k = Math.min(data.wave.length - 1, Math.ceil(((i + 1) * data.wave.length) / count));
      let level = 0;
      for (let n = j; n <= k; n++) level += data.wave[n] / (k - j + 1);
      let amp = 0.65 * data.wave[j] + 0.35 * level;
      steps.push([
        Math.round(i * size + 0.28 * size),
        Math.max(1.3 * dpr, Math.round((0.045 + (0.84 * amp) / 255) * height)),
      ]);
    }
    obj.dirty = true;
    lastTime = -1;
    update(audio.currentTime);
  }
  let lastTime = -1;
  function update(s) {
    if (main.classList.contains('hide') && !scrubbing) return;
    if (scrubbing) s = Number(seek.value);
    else seek.value = s;
    if ($('now').textContent !== time(s)) {
      $('now').textContent = time(s);
      seek.setAttribute('aria-valuetext', time(s));
    }
    if (s === lastTime && !obj.dirty) return;
    lastTime = s;
    const pos = (s / 28) * width;
    c.clearRect(0, 0, width, height);
    const thick = Math.max(1, Math.round(size * 0.46));
    for (let [x, v] of steps) {
      c.fillStyle = x < pos ? accent : x < hover ? '#f7ece9' : '#bfb4bca3';
      c.fillRect(x, Math.round((height - v) / 2), thick, v);
    }
    const marks = opt.pen.marks;
    c.fillStyle = accent;
    for (let i = 0; i < marks.length; i++) {
      if (marks[i])
        c.fillRect((i * width) / marks.length, 0, Math.ceil(width / marks.length), Math.max(1, 1.5 * dpr));
    }
    c.fillStyle = accent;
    c.shadowColor = accent;
    c.shadowBlur = 6 * dpr;
    c.fillRect(Math.max(0, Math.min(width - 2 * dpr, pos - dpr)), dpr, 2 * dpr, height - 2 * dpr);
    c.shadowBlur = 0;
  }
  function visible() {
    clearTimeout(timer);
    if (manual) return;
    if (main.classList.contains('hide')) obj.dirty = true;
    main.classList.remove('hide');
    if (playing && panel.hidden && !scrubbing) {
      timer = setTimeout(() => {
        if (panel.hidden && !scrubbing && playing && !manual) main.classList.add('hide');
      }, 2450);
    }
  }
  function playUI() {
    playing = !audio.paused && !audio.ended;
    if (playing) main.classList.add('started');
    else $('fps').textContent = '';
    $('playmark').setAttribute(
      'd',
      playing
        ? 'M7 5H12V23H7ZM16 5H21V23H16Z'
        : 'M8 5.9Q8 3.7 10 4.7L23 12.7Q24.9 14 23 15.3L10 23.3Q8 24.3 8 22.1Z',
    );
    setButton($('play'), playing ? 'Пауза' : 'Слушать', 'пробел');
    if (!playing) manual = false;
    visible();
    obj.dirty = true;
  }
  audio.addEventListener('play', playUI);
  audio.addEventListener('pause', playUI);
  audio.addEventListener('ended', () => {
    playUI();
    update(28);
  });
  const play = () => {
    if (audio.currentTime >= 27.995) audio.currentTime = 0;
    audio.play().catch((err) => {
      if (err.name !== 'AbortError') notice('Не удалось запустить звук. Нажми ещё раз.');
    });
  };
  const toggle = () => {
    audio.paused ? play() : audio.pause();
  };
  $('play').onclick = toggle;
  $('restart').onclick = () => {
    audio.currentTime = 0;
    play();
  };
  repeat.onclick = () => {
    audio.loop = !audio.loop;
    change(repeat, audio.loop);
    notice(audio.loop ? 'Повтор включён' : 'Повтор выключен', 1050);
  };
  $('lyrics').onclick = () => {
    opt.lyrics = !opt.lyrics;
    change($('lyrics'), opt.lyrics);
    obj.dirty = true;
    notice(opt.lyrics ? 'Текст включён' : 'Текст выключен', 1050);
  };
  audio.volume = 0.85;
  function sound() {
    let silent = audio.muted || audio.volume === 0;
    $('audible').style.display = silent ? 'none' : '';
    $('silent').style.display = silent ? '' : 'none';
    setButton($('mute'), silent ? 'Включить звук' : 'Выключить звук', 'M');
    slider(volume, silent ? 0 : audio.volume);
  }
  $('mute').onclick = () => {
    if (!audio.volume) {
      audio.muted = false;
      audio.volume = 0.85;
    } else audio.muted = !audio.muted;
    sound();
  };
  volume.oninput = () => {
    audio.volume = +volume.value;
    audio.muted = false;
    sound();
  };
  function hoverAt(e) {
    const rect = wave.getBoundingClientRect();
    let val = cap((e.clientX - rect.left) / rect.width);
    hover = val * width;
    obj.dirty = true;
    $('bubble').hidden = false;
    $('bubble').value = time(val * 28);
    $('bubble').style.left = val * 100 + '%';
  }
  function leave() {
    $('bubble').hidden = true;
    hover = -1;
    obj.dirty = true;
  }
  seek.onpointermove = hoverAt;
  seek.onpointerleave = leave;
  seek.onpointerdown = (e) => {
    scrubbing = true;
    continued = !audio.paused;
    if (continued) audio.pause();
    hoverAt(e);
  };
  seek.oninput = () => {
    audio.currentTime = cap(Number(seek.value), 0, 28);
    obj.dirty = true;
    update(audio.currentTime);
  };
  function finishSeek() {
    if (!scrubbing) return;
    scrubbing = false;
    leave();
    if (continued && audio.currentTime < 28) play();
    visible();
  }
  window.addEventListener('pointerup', finishSeek);
  window.addEventListener('pointercancel', finishSeek);
  function menu(show) {
    panel.hidden = !show;
    $('settings').setAttribute('aria-expanded', String(show));
    manual = false;
    visible();
  }
  $('settings').onclick = () => menu(panel.hidden);
  $('close').onclick = () => menu(false);
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!panel.hidden && !panel.contains(e.target) && !$('settings').contains(e.target)) {
        menu(false);
        if (stage.contains(e.target)) e.stopPropagation();
      }
    },
    true,
  );
  $('clean').onclick = () => {
    menu(false);
    manual = true;
    main.classList.add('hide');
    notice('Коснись экрана, чтобы вернуть управление', 2300);
  };
  function fullUI() {
    const on = !!document.fullscreenElement;
    setButton($('full'), on ? 'Свернуть' : 'Во весь экран', 'F');
    $('corners').setAttribute(
      'd',
      on ? 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4' : 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    );
  }
  document.addEventListener('fullscreenchange', fullUI);
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('clean').click();
    }
  };
  for (const [i, btn] of Array.from($('palettes').children).entries())
    btn.onclick = () => {
      stage.style.filter = palettes[i];
      for (let el of $('palettes').children) change(el, el === btn);
      accent = btn.style.getPropertyValue('--color');
      document.documentElement.style.setProperty('--accent', accent);
      obj.dirty = true;
    };
  const fx = $('fx');
  slider(fx, opt.fx * 100);
  fx.oninput = () => {
    opt.fx = +fx.value / 100;
    slider(fx, fx.value);
    $('amount').value = fx.value + '%';
    obj.dirty = true;
  };
  fx.oninput();
  $('save').onclick = () => {
    const u = URL.createObjectURL(new Blob([file], { type: 'text/html;charset=utf-8' })),
      a = document.createElement('a');
    a.href = u;
    a.download = 'Killshot.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
  };
  stage.oncontextmenu = (e) => e.preventDefault();
  let down = 0,
    origin,
    moved = false,
    ptr = null;
  function point(e) {
    opt.x = cap((e.clientX / innerWidth - 0.5) * 2, -1, 1);
    opt.y = cap((0.5 - e.clientY / innerHeight) * 2, -1, 1);
    if (down && Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 8) moved = true;
  }
  function release() {
    clearTimeout(timeout);
    opt.pen.end();
    opt.power = 0;
    down = 0;
    ptr = null;
  }
  stage.onpointerdown = (e) => {
    if (e.button !== 0 || ptr != null) return;
    down = performance.now();
    ptr = e.pointerId;
    moved = false;
    origin = [e.clientX, e.clientY];
    point(e);
    opt.pen.begin(e);
    stage.setPointerCapture(ptr);
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      opt.power = 1;
    }, 138);
  };
  stage.onpointermove = (e) => {
    if (ptr !== null && ptr !== e.pointerId) return;
    point(e);
    if (ptr === e.pointerId && moved) opt.pen.point(e);
  };
  stage.onpointerup = (e) => {
    if (e.pointerId !== ptr) return;
    if (manual && !moved && performance.now() - down < 228) {
      manual = false;
      visible();
    } else if (!moved && down && performance.now() - down < 228) toggle();
    release();
    if (e.pointerType !== 'mouse') opt.x = opt.y = 0;
  };
  stage.onpointerleave = () => {
    if (!down) opt.x = opt.y = 0;
  };
  stage.onpointercancel = () => {
    release();
    opt.x = opt.y = 0;
  };
  window.addEventListener('blur', release);
  hint.onpointerdown = () => {
    clearTimeout(timeout);
    opt.power = 1;
  };
  hint.onclick = () => {
    opt.power = 1;
    clearTimeout(timeout);
    timeout = setTimeout(release, 650);
  };
  window.addEventListener('pointerup', () => {
    if (!down) release();
  });
  hint.onpointercancel = release;
  window.addEventListener('pointermove', visible, { passive: true });
  window.addEventListener('pointerdown', visible, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Tab') {
      manual = false;
      visible();
      return;
    }
    if (e.target.tagName === 'SELECT' || (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')))
      return;
    const keys = {
      Space: toggle,
      KeyF: () => $('full').click(),
      KeyL: () => repeat.click(),
      KeyR: () => $('restart').click(),
      KeyM: () => $('mute').click(),
      KeyT: () => $('lyrics').click(),
      KeyH: () => (manual ? ((manual = false), visible()) : $('clean').click()),
      ArrowLeft: () => (audio.currentTime = Math.max(0, audio.currentTime - 1)),
      ArrowRight: () => (audio.currentTime = Math.min(28, audio.currentTime + 1)),
      Escape: () => menu(false),
    };
    if (keys[e.code]) {
      e.preventDefault();
      visible();
      if (!e.repeat || e.code.startsWith('Arrow')) keys[e.code]();
      obj.dirty = true;
    }
  });
  return obj;
}
