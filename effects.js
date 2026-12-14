import data from './analysis.json';
const { sin, cos, PI, min, max, pow, exp, abs, floor } = Math;
export const cap = (n, a = 0, b = 1) => min(b, max(a, n));
const ease = (t) => {
    t = cap(t);
    return t * t * (3 - 2 * t);
  },
  pulse = (s, a, b) => exp(-pow((s - a) / b, 2));
const { bass, body, air } = data;
const impacts = [
  5.48, 6.19, 8.31, 9.71, 11.14, 11.852, 12.568, 15.409, 16.85, 17.58, 19.719, 21.14, 22.568, 23.28, 23.98,
  26.87, 27.21,
];
const explosions = [6.18, 9.69, 11.14, 11.85, 17.57, 21.14, 22.55, 23.26, 27.24];
export function state(s, t, w, h, px, py, power, fx, active, video = false, cssHeight = h) {
  const n = cap((s * 60) | 0, 0, 1679),
    b = bass[n] / 255,
    a = air[n] / 255,
    voice = body[n] / 255;
  const k = (s + 64 - 69.505) / 0.713012;
  const hit = pow(1 - (k - floor(k)), 6);
  const choke = max(
    ease((s - 8.935) / 0.08) * ease((9.683 - s) / 0.08),
    ease((s - 20.357) / 0.08) * ease((21.1 - s) / 0.08),
  );
  const accent = impacts.reduce((v, q) => max(v, pulse(s, q + 0.02, 0.113)), 0);
  const kick = explosions.reduce((v, q) => max(v, pulse(s, q + 0.04, 0.14)), 0);
  const motion = active * fx,
    st = motion * (1 - choke);
  const intro = 1 - ease(s / 0.85),
    sw = sin(t * 0.74);
  let boost = power * (0.32 + 0.68 * fx);
  const intensity = active * (0.08 + b * 0.33 + voice * 0.13 + accent * 0.17 + a * 0.12) * fx;
  const radius = min(h * (cssHeight < 570 && !video ? 0.252 : 0.294), w * 0.37),
    portrait = w / h < 0.95;
  let moveX = 0,
    yaw = -0.31 + 0.135 * sw,
    roll = -0.164 + 0.064 * sin(t * 0.93),
    zoom = 1;
  // On the second chorus flip the angle, then move into the jewel for the final downbeat.
  const d = s - 11.409 * (s >= 16.8 ? 1 : 0),
    second = s >= 16.8;
  const mirror = second ? -1 : 1;
  if (active) {
    const push = ease((s - 4.5) / 1.5) * (1 - ease((s - 6.16) / 0.43));
    const drift = sin(s * 0.98) * 0.3 + sin(s * 1.81) * 0.11;
    const turn = (a) => ease((s - a) / 0.9);
    yaw +=
      motion *
      (drift +
        0.24 +
        push * 0.8 +
        0.58 * pulse(d, 8.85, 0.53) * mirror +
        TAU * (turn(11.57) - turn(22.91)) -
        0.73 * pulse(s, 17.34, 0.4) +
        0.46 * pulse(s, 24.2, 1.3));
    roll +=
      motion * (0.18 * sin(s * 1.65) + 0.078 * sin(s * 2.48) + 0.52 * push - 0.24 * pulse(d, 11.68, 0.39));
    moveX =
      motion *
      (portrait ? 0.68 : 1) *
      (0.41 * sin(s * 1.26) - 0.21 * sin(0.89 * s) + 0.32 * pulse(s, 14, 1.22));
    zoom +=
      motion *
      (0.13 * (1 - intro) +
        0.106 * sin(s * 1.55) +
        0.093 * accent +
        0.059 * hit +
        0.66 * push +
        0.32 * pulse(d, 8.75, 0.34) -
        0.32 * choke +
        0.21 * pulse(d, 11.5, 0.44) +
        0.38 * pulse(s, 17.15, 0.39) +
        0.55 * pulse(s, 20, 0.35) +
        0.36 * pulse(s, 23.18, 0.83) +
        0.68 * ease((s - 26.46) / 1.54));
  }
  const beat = (0.18 + st * (0.96 * b + 0.63 * hit + accent * 0.51) + 0.058 * cos(t * 4)) * (1 - choke);
  return {
    w,
    h,
    cx: w / 2,
    cy: h * (video ? 0.494 : cssHeight < 570 ? 0.429 : portrait ? 0.454 : 0.451),
    unit: radius,
    t,
    s,
    active,
    fx,
    boost,
    zoom: zoom + 0.23 * boost,
    energy: intensity * (1 - choke),
    pulse: beat + boost * 0.5,
    x: px,
    y: py,
    yaw: yaw + 0.55 * boost,
    roll: roll + 0.088 * boost,
    moveY: 0.064 + 0.029 * sw + st * 0.051 * sin(s * 2),
    moveX,
    accent,
    kick,
    air: a,
    choke,
    portrait,
    video,
  };
}
const TAU = PI * 2;
let seed = 413342;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const particles = Array.from({ length: 460 }, (_, i) => [
  random(),
  random(),
  random(),
  random(),
  random(),
  random(),
]);
const shards = Array.from({ length: 26 }, () => [
  random(),
  random(),
  random(),
  random(),
  random(),
  random(),
]);
function twinkle(c, x, y, r, k = 1, ang = 0) {
  if (k < 0.016) return;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.globalAlpha *= cap(k);
  let halo = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.74);
  halo.addColorStop(0, '#fff9e9');
  halo.addColorStop(0.12, '#ffdacf90');
  halo.addColorStop(0.38, '#ff908a31');
  halo.addColorStop(1, '#ff686900');
  c.fillStyle = halo;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  c.fillStyle = '#fffcf9';
  c.beginPath();
  c.moveTo(0, -r * 1.2);
  c.quadraticCurveTo(r * 0.014, -r * 0.014, r * 0.82, 0);
  c.quadraticCurveTo(r * 0.016, r * 0.014, 0, 1.22 * r);
  c.quadraticCurveTo(-r * 0.014, r * 0.016, -0.82 * r, 0);
  c.quadraticCurveTo(-r * 0.014, -r * 0.012, 0, -r * 1.2);
  c.fill();
  c.restore();
}
function shard(c, x, y, w, h, angle, light) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(w, h);
  const tri = (x0, y0, x1, y1, x2, y2, col) => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.lineTo(x2, y2);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  };
  tri(-0.66, -0.8, 0.69, -0.12, -0.48, 1.12, '#310407');
  tri(-0.66, -0.8, -0.14, 0.08, -0.48, 1.12, '#fb2137');
  tri(0.69, -0.12, -0.14, 0.08, -0.48, 1.12, light > 0.74 ? '#ff1521' : '#770813');
  tri(-0.66, -0.8, 0.69, -0.12, -0.14, 0.08, light > 0.9 ? '#ffe8d9' : '#bd091d');
  tri(-0.66, -0.8, -0.14, 0.08, -0.6, -0.47, '#fff0de');
  c.restore();
}
function spray(c, e) {
  const { w, h, cx, cy, unit: r, t, s, energy, boost, fx, portrait, x, y, air: a, active, zoom } = e;
  const size = min(h, w * 1.7) / 840,
    drive = active * s * 0.148;
  c.save();
  for (let i = 0; i < (e.light ? 235 : particles.length) * (0.31 + 0.66 * min(fx, 1)); i++) {
    const [u, v, z, o, m, b] = particles[i],
      d = (z + t * (0.008 + b * 0.032) + drive * o) % 1;
    const scale = 0.24 + d * 1.16 + boost * 0.23 + energy * 0.05;
    const p = (u - 0.5) * w * 1.93,
      q = (v - 0.5) * h * 1.82;
    const xx = cx + (p + sin(4 * m + t * 0.3) * 26 * size) * scale - x * 70 * d * size,
      yy = cy + q * scale + cos(o * 4 + t * 0.5) * 14 * size + y * 30 * d * size;
    if (xx < -10 || yy < -10 || xx > w + 10 || yy > h + 10) continue;
    const blink = 0.53 + 0.47 * sin(t * (0.7 + o * 2.28) + m * 12);
    const inside = cap((Math.hypot(xx - cx, yy - cy) / r - 0.76) * 3.2, 0.08, 1);
    const lum =
      cap((1 - d) * 8) * cap(6 * d) * (0.26 + blink * 0.64 + energy * 0.29 + 0.34 * boost) * inside;
    const len = (0.42 + pow(b, 3) * 1.8) * size * (0.58 + scale * 0.7);
    c.globalAlpha = cap(lum);
    c.fillStyle = o < 0.23 ? '#fffaf4' : o < 0.39 ? '#ffab9c' : '#ff192b';
    c.beginPath();
    c.arc(xx, yy, len * 0.74, 0, TAU);
    c.fill();
    if ((o > 0.58 && b > 0.67) || boost > 0.18) {
      c.strokeStyle = c.fillStyle;
      c.lineWidth = max(0.6, len * 0.65);
      c.beginPath();
      c.moveTo(xx, yy);
      const tail = 0.006 * m + boost * 0.115 * o + 0.013 * energy;
      c.lineTo(xx - p * tail, yy - q * tail);
      c.stroke();
    }
    if (b > 0.95 && o > 0.38) twinkle(c, xx, yy, (3.5 + blink * 5) * size, 0.76 * blink, -0.25);
  }
  if (fx > 0) {
    for (let i = 0; i < shards.length; i++) {
      const [u, v, z, o, m, b] = shards[i],
        d = (z + t * (0.022 + b * 0.009) + drive * 0.42) % 1;
      const angle = u * TAU + sin(t * 0.26 + m * 4) * 0.19;
      const len = (1.08 + d * d * 2.44 + boost * 0.38) * r;
      const xx = cx + cos(angle) * len * 1.16 + (-x * 64 * d + 25 * sin(b * 4 + t * 0.7)) * size;
      const yy = cy + sin(angle) * len * 0.76 + (y * 44 * d + 14 * sin(b * 5 + t)) * size;
      const alpha = cap((1 - d) * 5) * cap(d * 12);
      c.globalAlpha = cap(alpha * (0.38 + 0.52 * m) * fx);
      const a = t * (0.45 + b * 0.9) + o * 49;
      const scale = (3 + m * 10 + energy * 8) * (1.9 * d + 0.13) * size;
      shard(c, xx, yy, scale * cos(a * 1.2), scale * (0.68 + b * 1.17), a, sin(a));
      if (sin(a) > 0.89) twinkle(c, xx, yy + scale * 0.46, scale * 1.14, cap((sin(a) - 0.89) * 10), 0.13);
    }
  }
  c.restore();
}
function impactsFX(c, e) {
  const { t, s, cx, cy, w, h, fx, active, unit: r, boost } = e;
  if (active && fx > 0)
    for (const t0 of explosions) {
      const q = (s - t0) / 0.87;
      if (q < 0 || q > 1) continue;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 105; j++) {
        const [u, v, z, o, m, b] = particles[j],
          l = (0.45 + q * (1.1 + 4 * z)) * r,
          an = v * TAU;
        const x = cos(an),
          y = sin(an);
        c.globalAlpha = cap((1 - q) * (1 - q) * 1.35 * fx);
        c.lineWidth = (0.002 + 0.006 * o) * r;
        c.strokeStyle = m > 0.82 ? '#ffdbc6' : '#ff1932';
        c.beginPath();
        c.moveTo(cx + x * l, cy + y * l);
        c.lineTo(cx + x * (l + r * z * 0.41), cy + y * (l + r * z * 0.41));
        c.stroke();
      }
      c.restore();
    }
  if (boost > 0.01) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.translate(cx, cy);
    c.scale(1, 0.88);
    for (let i = 0; i < 3; i++) {
      let z = (t * 1.26 + i / 3) % 1;
      c.strokeStyle = '#ff3655';
      c.globalAlpha = cap(boost * (1 - z) * 0.42);
      c.lineWidth = (0.003 + z * 0.014) * r;
      c.beginPath();
      c.arc(0, 0, (0.64 + z * 2.54) * r, 0, TAU);
      c.stroke();
    }
    c.restore();
  }
}
let grain;
function grainLayer(c, w, h, t) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 217;
    let p = grain.getContext('2d'),
      d = p.createImageData(217, 217);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = random() * 255;
      d.data[i + 3] = 255;
    }
    p.putImageData(d, 0, 0);
  }
  c.save();
  c.translate((-floor(t * 51) * 39) % 217, (-floor(t * 27) * 99) % 217);
  c.fillStyle = c.createPattern(grain, 'repeat');
  c.globalAlpha = 0.038;
  c.fillRect(0, 0, w + 217, h + 217);
  c.restore();
}
export function decorate(c, e, m, drawType, lyrics) {
  const { t, s, unit: r, active, w, h, energy, fx, kick, boost, choke } = e;

  spray(c, e);
  impactsFX(c, e);
  if (m && fx > 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let [i, [x, y, z, l, q]] of [
      [-0.58, 0.785, 0.22, 0.105, 2.5],
      [0.73, 0.575, 0.37, 0.079, 1.1],
      [-1.15, -0.413, 0.28, 0.082, 0.54],
      [1.07, 0.29, 0.38, 0.099, 2.81],
      [0.33, -0.708, 0.31, 0.052, 3.51],
      [-0.78, 0.33, 0.36, 0.067, 2.2],
    ].entries()) {
      const [u, v] = m.project(x, y, z),
        a = pow(0.5 + 0.5 * sin(t * (1.68 + i * 0.16) + q * 3.1), 3);
      twinkle(
        c,
        u,
        v,
        r * l * (0.69 + a * 0.51 + energy * 0.47),
        (0.11 + a * 0.86 + 0.1 * boost) * fx,
        0.08 * sin(t) + 0.13,
      );
    }
    c.restore();
  }
  if (active) {
    c.fillStyle = 'rgba(8,0,4,' + cap(fx * (0.128 + 0.24 * choke)) + ')';
    c.fillRect(0, 0, w, h);
  }
  if (lyrics || s === 0 || s >= 28) drawType(c, e, lyrics);
  if (active && fx) {
    c.fillStyle = 'rgba(255,197,189,' + cap(0.21 * kick * fx) + ')';
    c.fillRect(0, 0, w, h);
    if (s > 27.81) {
      c.fillStyle = 'rgba(9,2,4,' + ease((s - 27.81) / 0.19) + ')';
      c.fillRect(0, 0, w, h);
    }
  }
  if (!e.light) grainLayer(c, w, h, fx ? t : 0);
}
