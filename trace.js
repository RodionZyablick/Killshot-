// Timed pen segments are stored only in memory. A replay samples audio time
// directly, so seeking backwards and pausing don't desynchronize the drawing.
export function lightPen(audio) {
  const strokes = [],
    temporary = [];
  const marks = new Uint16Array(140);
  let previous = null;
  const clear = document.getElementById('clear');
  clear.onclick = () => {
    strokes.length = temporary.length = 0;
    marks.fill(0);
    previous = null;
    clear.hidden = true;
  };
  function begin(e) {
    previous = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
  }
  function point(e) {
    if (!previous) return;
    const x = e.clientX / innerWidth,
      y = e.clientY / innerHeight;
    if (Math.hypot((previous.x - x) * innerWidth, (previous.y - y) * innerHeight) < 3) return;
    const list = audio.paused ? temporary : strokes;
    const t = audio.paused ? performance.now() / 1000 : audio.currentTime;
    const index = Math.min(marks.length - 1, Math.floor(t * 5));
    if (list === strokes) marks[index]++;
    list.push({ t, x, y, start: previous, index });
    if (list.length > 3600) {
      const removed = list.splice(0, 360);
      if (list === strokes) for (const item of removed) marks[item.index]--;
    }
    previous = { x, y };
    clear.hidden = !strokes.length;
  }
  function render(c, e) {
    const { s, w, h, unit, fx } = e;
    const now = performance.now() / 1000;
    if (temporary.length && now - temporary.at(-1).t > 1.1) temporary.length = 0;
    if (!strokes.length && !temporary.length) return;
    c.save();
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    const thickness = Math.max(1.25, unit * 0.009);
    function segment(p, age) {
      if (age < 0 || age > 1.07) return;
      const q = (1 - age / 1.07) ** 2;
      const x = p.x * w,
        y = p.y * h,
        ax = p.start.x * w,
        ay = p.start.y * h;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(x, y);
      for (const [color, factor, alpha] of [
        ['#ff0038', 9, 0.15],
        ['#ff1831', 3, 0.55],
        ['#fff8dc', 1, 1],
      ]) {
        c.strokeStyle = color;
        c.globalAlpha = q * alpha;
        c.lineWidth = thickness * factor * (0.4 + 0.65 * q);
        c.stroke();
      }
      const a = p.t * 139;
      c.fillStyle = '#ffaaa0';
      c.globalAlpha = q;
      c.fillRect(
        x + Math.sin(a) * age * unit * 0.34 * fx,
        y + Math.cos(2 * a) * age * unit * 0.48 * fx,
        2 * thickness * q,
        2 * thickness * q,
      );
    }
    if (s > 0 && s < 28) for (const p of strokes) segment(p, s - p.t);
    for (const p of temporary) segment(p, now - p.t);
    c.restore();
  }
  return {
    marks,
    begin,
    point,
    render,
    end() {
      previous = null;
    },
    get fading() {
      return temporary.length > 0;
    },
  };
}
