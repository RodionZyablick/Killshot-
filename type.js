import { cap } from './effects.js';
const { sin, cos, max, min, abs, pow } = Math;
const ease = (v) => 1 - pow(1 - cap(v), 3);
const scenes = [];
function line(start, end, str, times, font, width, dx, dy, angle, mode = 'slide', color = '#fff8f0') {
  scenes.push({ start, end, str, times, font, width, dx, dy, angle, mode, color, index: scenes.length });
}
// The vocal is split at syllable onsets. Offsets are seconds from 01:04.
line(0.34, 1.04, 'Yeah', [0.34], 'swash', 1.93, -0.52, -0.08, -0.15, 'spin');
line(0.99, 2.54, 'I knew it', [1, 1.25, 1.89], 'display', 2.84, 0.31, 0.02, -0.081);
line(2.5, 4.6, 'I’ve been', [2.55, 2.96], 'serif', 1.83, -0.41, -0.29, -0.049);
line(3.55, 4.67, 'through it', [3.55, 4.32], 'swash', 3.32, 0.13, 0.28, -0.075, 'rise');
line(4.67, 6.92, 'Oh', [4.67], 'display', 0.92, -1.06, -0.5, 0.079, 'rise');
line(6.1, 6.95, 'God', [6.11], 'goth', 2.13, 0.29, 0.22, 0.05, 'zoom');
function chorus(offset, repeat) {
  function add(a, b, str, times, font, w, x, y, angle, mode, col) {
    line(
      a + offset,
      b + offset,
      str,
      times.map((t) => t + offset),
      font,
      w,
      repeat ? -x : x,
      y,
      repeat ? -angle : angle,
      mode,
      col,
    );
  }
  add(6.86, 8.29, 'can you', [6.88, 7.24], 'display', 1.86, -0.67, -0.34, -0.067, 'slide');
  add(7.56, 8.34, 'make my', [7.58, 7.95], 'swash', 2.68, 0.38, 0.27, -0.077, 'rise');
  add(8.27, 8.98, 'heart', [8.27], repeat ? 'goth' : 'swash', 2.66, 0, 0, -0.1, 'zoom');
  add(8.955, 9.64, 'STOP', [8.97], 'impact', 2.78, 0.0, 0, 0, 'cut');
  if (!repeat) add(9.659, 11.13, 'Hit me', [9.67, 10.08], 'serif', 2.07, 0.49, -0.32, 0.044, 'slide');
  else add(9.659, 11.13, 'Honey', [9.67], 'swash', 2.46, 0.21, -0.42, 0.046, 'spin');
  add(10.42, 11.16, 'with your', [10.44, 10.75], 'display', 2.14, -0.18, 0.34, 0.049, 'rise');
  add(11.097, 12.51, 'Kill', [11.12], 'goth', 1.86, -0.56, -0.465, -0.118, 'zoom');
  add(11.802, 12.56, 'Shot', [11.82], 'goth', 2.26, 0.465, 0.424, -0.129, 'zoom');
  add(12.54, 14.46, 'baby', [12.55], 'swash', 2.69, -0.09, -0.024, -0.12, 'spin');
  add(14.395, 15.88, 'I mean it', [14.425, 14.745, 15.135], 'display', 2.68, -0.38, -0.18, -0.058, 'slide');
  add(15.385, 15.94, 'so', [15.405], 'serif', 0.78, 0.75, 0.33, 0.1, 'zoom');
  add(
    15.85,
    repeat ? 16.96 : 17.52,
    'serious',
    [15.878],
    repeat ? 'swash' : 'serif',
    3.37,
    0.0,
    -0.04,
    -0.063,
    'spin',
  );
}
chorus(0, false);
line(17.5, 18.28, 'God', [17.5], 'goth', 2.98, 0.035, -0.03, -0.083, 'zoom');
chorus(11.409, true);
const typefaces = {
  display: [-0.021, 0.338],
  serif: [-0.042, 0.35],
  swash: [0, 0.29],
  goth: [-0.017, 0.29],
  impact: [-0.019, 0.36],
};
const base = 190;
function font(c, name) {
  c.font = base + 'px ' + (name === 'impact' ? 'serif' : name);
  c.wordSpacing = (name === 'swash' ? 0 : 13) + 'px';
  c.letterSpacing = typefaces[name][0] * base + 'px';
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
}
function ink(c, word, x, y, k, color, ghost = false) {
  c.fillStyle = color;
  c.shadowColor = '#200005e6';
  c.shadowBlur = 14 * k;
  c.shadowOffsetY = k * 2.6;
  c.fillText(word, x, y);
  c.shadowOffsetY = 0;
  c.shadowColor = ghost ? '#fff2e591' : '#fff0e246';
  c.shadowBlur = k * 8;
  c.fillText(word, x, y);
  c.shadowBlur = 0;
}
function title(c, e) {
  const { w, h, t, s, cx, cy, x, y, unit: r, fx, boost, active } = e;
  const eta = active ? cap((s - 0.12) / 0.26) : 0;
  if (eta >= 1) return;
  const len = min(r * 3.26, w * 0.86) * (1 + boost * 0.05);
  c.save();
  c.globalAlpha = 1 - eta;
  c.translate(cx - r * 0.035 - x * r * 0.065, cy + y * r * 0.075 + 0.023 * r + 0.015 * r * cos(t * 0.94));
  c.rotate(-0.094 + 0.01 * sin(t * 0.74) - 0.135 * eta);
  font(c, 'swash');
  let text = 'Killshot',
    m = c.measureText(text),
    k = (len / m.width) * (1 + 0.95 * fx * eta ** 3);
  c.scale(k, k * 0.976);
  let l = -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) * 0.5;
  let by = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.52;
  ink(c, text, l, by, k, '#fff9f2', true);
  c.restore();
}
export function drawType(c, e, lyrics) {
  const { s, t, unit: r, w, h, cx, cy, x, y, fx, boost, portrait, accent } = e;
  if ((s < 0.4 && lyrics) || s === 0 || s >= 28) title(c, e);
  if (s >= 28 || !lyrics) return;
  for (const p of scenes) {
    if (s < p.start - 0.055 || s > p.end + 0.091) continue;
    let { start, end, str, times, width, dx, dy, angle, mode, index } = p;
    let a = (s - start) / (end - start),
      exit = cap((s - end + 0.076) / 0.161),
      d = index % 2 === 1 ? -1 : 1;
    let fade = 1 - exit,
      progress = cap(a),
      z = 1 + fx * (0.063 * accent + 0.068 * a + 0.142 * boost);
    const sc = portrait ? min(1, w / r / 4.1) : min(1, w / r / 4.64);
    const span = width * r * sc;
    c.save();
    font(c, p.font);
    if (!p.parts) {
      const words = str.split(' '),
        dims = c.measureText(str);
      p.len = dims.width;
      p.parts = words.map((word, i) => {
        let prefix = words.slice(0, i).join(' ') + (i ? ' ' : '');
        let px =
          c.measureText(prefix).width - 0.5 * (dims.actualBoundingBoxRight - dims.actualBoundingBoxLeft);
        return { word, px, width: c.measureText(word).width };
      });
    }
    let size = span / p.len;
    let x0 = cx + dx * r * sc - x * r * 0.085,
      y0 = cy + dy * r * (portrait ? sc * 1.22 : 1) + y * r * 0.077;
    if (mode === 'cut') {
      z = 1 + (1 - ease((s - start) / 0.22)) * 0.72 * fx;
      y0 = cy;
      x0 = cx;
    }
    let fly = exit ** 3 * fx;
    c.translate(x0 + d * r * 0.144 * sc * fx * (progress - 0.45) + d * fly * r * 0.62, y0 - r * 0.36 * fly);
    c.rotate(angle + fx * (0.036 * sin(t * 2 + index) + d * fly * 0.26));
    c.scale(size * z * (1 + fly), size * z * (1 + fly));
    for (let j = 0; j < p.parts.length; j++) {
      const b = p.parts[j],
        now = times[j];
      if (s < now - 0.055) continue;
      let dt = s - now + 0.055,
        enter = 1 - ease(dt / (mode === 'cut' ? 0.108 : 0.273)),
        al = cap(dt / 0.096) * fade;
      let dist = fx * enter;
      const u = b.px + b.width * 0.5,
        v = typefaces[p.font][1] * base;
      c.save();
      c.translate(u, 0);
      if (mode === 'slide') c.translate(d * dist * base * 2.23, dist * base * 0.28);
      if (mode === 'spin') {
        c.translate(d * dist * base * 1.34, dist * base * 0.18);
        c.rotate(d * dist * 0.61);
      }
      if (mode === 'rise') c.translate(-d * dist * base * 0.35, dist * base * 1.16);
      if (mode === 'zoom') {
        c.scale(1 + dist * 1.6, 1 + dist * 1.6);
        c.rotate(d * dist * 0.18);
      }
      if (fx > 0.12 && (dist > 0.05 || mode === 'cut' || (mode === 'zoom' && a < 0.45))) {
        c.fillStyle = '#ff122f';
        c.globalAlpha = al * cap(0.69 * dist + 0.31) * min(1, fx);
        c.fillText(b.word, -b.width * 0.5 + base * (0.026 + d * dist * 0.36), v + base * 0.021);
        c.globalAlpha = al * 0.24 * min(1, fx);
        c.fillStyle = '#ffe9dc';
        c.fillText(b.word, -b.width * 0.5 - base * (0.021 + d * dist * 0.36), v - base * 0.01);
      }
      if (mode === 'cut' && fx > 0) {
        c.strokeStyle = '#ffe3e0';
        c.lineWidth = 1.25;
        c.globalAlpha = cap(al * fx * 0.33 * (1 - progress));
        for (let side of [-1, 1])
          c.strokeText(b.word, -b.width * 0.5, v + side * base * (0.635 + 0.187 * a));
      }
      c.globalAlpha = cap(al);
      ink(c, b.word, -b.width * 0.5, v, size, p.color);
      c.restore();
    }
    c.restore();
  }
}
