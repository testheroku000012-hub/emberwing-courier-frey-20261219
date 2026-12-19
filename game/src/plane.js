// The courier aircraft itself: a red-and-cream propeller post plane drawn in chase
// view (banking, pitching, spinning prop, nav lights) and a cockpit nose view.
// Chase view reads tail-first: fin and tailplane nearest, long wing mid-frame,
// glass canopy and engine cowl ahead, propeller disc beyond the nose.
import { PALETTE, VIEW } from './config.js';

function shape(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function strut(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function drawCourierPlane(ctx, state, time) {
  if (state.camera === 'cockpit') return drawCockpitNose(ctx, state, time);
  const cx = VIEW.width / 2 + state.roll * 24;
  const cy = VIEW.height * 0.652 - state.pitch * 84 + Math.sin(time * 2.1) * 2.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.8);
  ctx.scale(0.99, 0.99);

  ellipse(ctx, 0, 104, 265, 24, 'rgba(20,16,40,0.18)');

  // Main wing: long tapered span ahead of the tail, cream with red tips.
  shape(ctx, [[-294, 8], [-110, -26], [110, -26], [294, 8], [278, 40], [100, 14], [-100, 14], [-278, 40]], PALETTE.planeCream);
  shape(ctx, [[-294, 8], [-212, -6], [-204, 28], [-278, 40]], PALETTE.planeRed);
  shape(ctx, [[294, 8], [212, -6], [204, 28], [278, 40]], PALETTE.planeRed);
  ctx.strokeStyle = 'rgba(120,70,50,0.32)'; ctx.lineWidth = 2;
  for (const x of [-240, -185, -138, 138, 185, 240]) {
    ctx.beginPath(); ctx.moveTo(x, -14 + Math.abs(x) * 0.08); ctx.lineTo(x * 0.97, 30); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,50,40,0.5)';
  ctx.beginPath(); ctx.moveTo(-272, 30); ctx.lineTo(-128, 6); ctx.moveTo(272, 30); ctx.lineTo(128, 6); ctx.stroke();
  // Wing roundels: ember sun on cream.
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 168, 4, 26, 13, PALETTE.lantern);
    ellipse(ctx, side * 168, 4, 14, 7, '#fff3d6');
  }

  // Tailplane and fin, closest to the camera.
  shape(ctx, [[-126, 82], [-34, 64], [34, 64], [126, 82], [112, 104], [-112, 104]], PALETTE.planeRed);
  shape(ctx, [[-112, 104], [112, 104], [94, 92], [-94, 92]], PALETTE.planeCream);
  shape(ctx, [[-15, 96], [-8, 22], [6, 4], [21, 24], [17, 96]], PALETTE.planeRed);
  shape(ctx, [[-7, 36], [7, 15], [15, 36], [12, 68], [-4, 68]], PALETTE.planeCream);
  ellipse(ctx, 5, 50, 11, 13, PALETTE.lantern);
  ellipse(ctx, 5, 50, 6, 7, '#fff3d6');

  // Fuselage: wide tapered body running away to the engine cowl.
  const bodyGrad = ctx.createLinearGradient(-58, 0, 58, 0);
  bodyGrad.addColorStop(0, '#8e1f1f');
  bodyGrad.addColorStop(0.3, PALETTE.planeRed);
  bodyGrad.addColorStop(0.52, '#e05252');
  bodyGrad.addColorStop(0.74, PALETTE.planeRed);
  bodyGrad.addColorStop(1, '#7e1b1b');
  shape(ctx, [[-30, 100], [-52, 40], [-56, -8], [-42, -52], [-19, -80], [19, -80], [42, -52], [56, -8], [52, 40], [30, 100]], bodyGrad);
  shape(ctx, [[-15, 98], [-20, 26], [-17, -44], [-8, -78], [8, -78], [17, -44], [20, 26], [15, 98]], PALETTE.planeCream);
  // Post satchel strapped behind the cockpit, brass clasp catching the light.
  shape(ctx, [[-34, 54], [34, 54], [29, 84], [-29, 84]], '#8a5a33');
  shape(ctx, [[-34, 54], [34, 54], [32, 67], [-32, 67]], '#a06a3c');
  ctx.fillStyle = '#ffd873'; ctx.fillRect(-8, 63, 16, 11);
  // Wing struts from the lower fuselage.
  strut(ctx, -34, 34, -150, 2, 5, '#7e4a3a');
  strut(ctx, 34, 34, 150, 2, 5, '#7e4a3a');

  // Glass canopy with dusk glint and the pilot's silhouette.
  const glass = ctx.createLinearGradient(-34, -60, 34, 20);
  glass.addColorStop(0, '#bfe6ff'); glass.addColorStop(0.45, '#4a7fa5'); glass.addColorStop(1, '#1d3550');
  shape(ctx, [[-32, 26], [-36, -14], [-20, -52], [0, -63], [20, -52], [36, -14], [32, 26]], glass);
  ellipse(ctx, 0, -12, 15, 19, 'rgba(28,22,34,0.85)');
  ellipse(ctx, 0, -31, 11, 10, '#e8b48a');
  shape(ctx, [[-12, -35], [12, -35], [10, -44], [-10, -44]], '#5a3a26');
  ctx.strokeStyle = 'rgba(255,240,210,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-23, -38); ctx.quadraticCurveTo(-29, -4, -21, 18); ctx.stroke();
  ctx.strokeStyle = PALETTE.planeDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, 25); ctx.stroke();

  // Engine cowl, exhaust stacks and the propeller disc beyond the nose.
  ellipse(ctx, 0, -82, 41, 19, '#5e1616');
  ellipse(ctx, 0, -86, 31, 13, PALETTE.planeDark);
  strut(ctx, -36, -64, -48, -48, 6, '#4a3436');
  strut(ctx, 36, -64, 48, -48, 6, '#4a3436');
  ctx.save();
  ctx.translate(0, -92);
  ellipse(ctx, 0, 0, 86, 21, 'rgba(240,230,215,0.15)');
  ctx.strokeStyle = 'rgba(255,244,220,0.42)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 21, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = state.propAngle + i * Math.PI;
    const bx = Math.cos(a) * 80, by = Math.sin(a) * 19;
    strut(ctx, -bx * 0.14, -by * 0.14, bx, by, 8, 'rgba(70,44,30,0.88)');
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
  }
  ellipse(ctx, 0, 0, 12, 8, '#d8d2c4');
  ctx.restore();

  // Fixed landing gear with cream spats.
  for (const side of [-1, 1]) {
    strut(ctx, side * 36, 26, side * 68, 74, 7, '#3a2c2c');
    strut(ctx, side * 16, 40, side * 68, 74, 6, '#3a2c2c');
    shape(ctx, [[side * 50, 58], [side * 88, 58], [side * 94, 88], [side * 56, 94]], PALETTE.planeCream);
    shape(ctx, [[side * 50, 58], [side * 88, 58], [side * 90, 70], [side * 53, 70]], PALETTE.planeRed);
    ellipse(ctx, side * 72, 94, 18, 10, '#1c1c22');
  }
  ellipse(ctx, 0, 110, 9, 7, '#1c1c22');

  // Navigation lights and strobing beacon.
  const strobe = (time % 1.1) < 0.09 ? 1 : 0.25;
  for (const [x, y, colour, r] of [[-288, 24, '#ff4b3e', 7], [288, 24, '#3eff7a', 7], [0, 100, '#ffffff', 5]]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colour + '44';
    ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = `rgba(255,90,60,${strobe})`;
  ctx.beginPath(); ctx.arc(6, 10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCockpitNose(ctx, state, time) {
  const cx = VIEW.width / 2, cy = VIEW.height * 0.86 - state.pitch * 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.9);
  const cowl = ctx.createLinearGradient(-260, 0, 260, 0);
  cowl.addColorStop(0, '#7e1b1b'); cowl.addColorStop(0.5, '#d64545'); cowl.addColorStop(1, '#7e1b1b');
  shape(ctx, [[-300, 130], [-190, -30], [-80, -86], [80, -86], [190, -30], [300, 130]], cowl);
  shape(ctx, [[-70, -84], [70, -84], [46, 130], [-46, 130]], PALETTE.planeCream);
  ctx.save();
  ctx.translate(0, -96);
  ellipse(ctx, 0, 0, 330, 92, 'rgba(240,230,215,0.13)');
  ctx.strokeStyle = 'rgba(255,244,220,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 330, 92, 0, 0, Math.PI * 2); ctx.stroke();
  const a = state.propAngle;
  strut(ctx, -Math.cos(a) * 310, -Math.sin(a) * 86, Math.cos(a) * 310, Math.sin(a) * 86, 16, 'rgba(70,44,30,0.8)');
  ellipse(ctx, 0, 0, 26, 18, '#d8d2c4');
  ctx.restore();
  void time;
  ctx.restore();
}

export function drawExhaustTrail(ctx, state, time) {
  if (state.throttle < 0.35 || state.camera === 'cockpit') return;
  const cx = VIEW.width / 2 + state.roll * 24;
  const cy = VIEW.height * 0.652 - state.pitch * 84;
  for (let i = 0; i < 9; i++) {
    const t = ((time * 2.6 + i / 9) % 1);
    const x = cx + Math.sin(i * 7.3 + time) * 8 * t - state.roll * 60 * t;
    const y = cy + 108 + t * 110;
    ctx.fillStyle = `rgba(255,225,200,${(0.15 * (1 - t)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 5 + t * 16, 0, Math.PI * 2); ctx.fill();
  }
}
