// The atlas contains isolated WebGL renders at regular camera angles, never a timeline.
// Frame selection follows the live rotation, including scrubbing and touch.
export async function lightScene() {
  const atlas = new Image();
  atlas.src = ATLAS;
  await atlas.decode();
  const tw = atlas.width / 8,
    th = atlas.height / 8;
  return function draw(c, e) {
    const { x, y, moveX, moveY, zoom, pulse, unit, t, roll, yaw, energy, boost } = e;
    const angle = yaw + 0.65 * x;
    const i = ((Math.round((angle * 64) / (2 * Math.PI)) % 64) + 64) % 64;
    const left = (i % 8) * tw,
      top = Math.floor(i / 8) * th;
    const r = unit * zoom * (1 + pulse * 0.046);
    c.save();
    c.translate(e.cx + unit * (moveX + 0.071 * x), e.cy - unit * (moveY + 0.06 * y));
    c.rotate(-roll + x * 0.074 + 0.065 * y);
    const sy = 1 - 0.074 * y * y - 0.028 * Math.sin(t * 0.91) * y;
    c.transform(1, 0.07 * y * Math.sin(angle), 0.11 * y, sy, 0, 0);
    c.scale(r / 136, r / 136);
    c.drawImage(atlas, left, top, tw, th, -tw * 0.5, -th * 0.5, tw, th);
    if (energy + boost > 0.01) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.min(0.54, energy * 0.48 + boost * 0.19);
      c.drawImage(atlas, left, top, tw, th, -tw * 0.5, -th * 0.5, tw, th);
    }
    c.restore();
  };
}
