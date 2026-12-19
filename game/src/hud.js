// Heads-up display, lit instrument panel, minimap and the title / end screens.
import { MISSION_TEXT, PALETTE, VIEW, clamp, formatClock, headingDegrees } from './config.js';
import { ISLANDS, RINGS, RUNWAY } from './world.js';
import { currentTarget } from './physics.js';

function panelBox(ctx, x, y, w, h, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(16,20,32,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,150,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function hudText(ctx, text, x, y, size, colour = PALETTE.hudInk, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,12,20,0.65)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

export function drawTopHud(ctx, state) {
  const altFt = Math.round(state.y * 3.28084);
  const target = currentTarget(state);
  const distM = Math.round(Math.hypot(target.x - state.x, target.z - state.z));
  panelBox(ctx, 18, 16, 452, 64);
  hudText(ctx, `ALT ${altFt.toLocaleString('en-US')} ft`, 34, 38, 24);
  hudText(ctx, `SPD ${Math.round(state.speedKt)} kt`, 204, 38, 24, state.stalled ? PALETTE.gaugeRed : PALETTE.hudInk);
  hudText(ctx, `HDG ${String(headingDegrees(state.yaw)).padStart(3, '0')}°`, 336, 38, 24);
  hudText(ctx, `AGL ${Math.round(state.aglFt || altFt)} ft   WIND ${state.windKt} kt   FUEL ${Math.round(state.fuel)}%`,
    36, 66, 15, '#ffd9a8', 'left', 600);

  panelBox(ctx, VIEW.width - 448, 16, 430, 64);
  const mission = state.ringIndex < RINGS.length
    ? `LANTERN ${state.ringIndex + 1} / ${RINGS.length} — ${target.label}`
    : 'ALL LANTERNS LIT — LAND AT EMBER FIELD';
  hudText(ctx, mission, VIEW.width - 430, 38, 18, PALETTE.lanternCore);
  hudText(ctx, `SCORE ${state.score.toLocaleString('en-US')}   TIME ${formatClock(state.elapsed)}   TARGET ${distM} m`,
    VIEW.width - 430, 66, 15, '#ffd9a8', 'left', 600);

  // Direction arrow toward the active target, under the compass line.
  const bearing = Math.atan2(target.x - state.x, target.z - state.z);
  let rel = bearing - state.yaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const ax = VIEW.width / 2, ay = 52;
  panelBox(ctx, ax - 86, 16, 172, 64);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel);
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(11, 10); ctx.lineTo(0, 3); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  hudText(ctx, state.ringIndex < RINGS.length ? `RING ${state.ringIndex + 1}` : 'RUNWAY', ax, 72, 13, PALETTE.lanternCore, 'center');
}

function drawGauge(ctx, cx, cy, r, label, valueText, fraction, colour, ticks = 9) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gaugeFace; ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,150,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < ticks; i++) {
    const a = Math.PI * 0.78 + (i / (ticks - 1)) * Math.PI * 1.44;
    ctx.strokeStyle = i === ticks - 1 ? PALETTE.gaugeRed : '#9fb4d8';
    ctx.lineWidth = i % 2 ? 2 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  const needleA = Math.PI * 0.78 + clamp(fraction, 0, 1) * Math.PI * 1.44;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleA) * (r - 13), cy + Math.sin(needleA) * (r - 13)); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = '#d8d2c4'; ctx.fill();
  hudText(ctx, label, cx, cy + r * 0.52, 12, '#9fb4d8', 'center', 700);
  hudText(ctx, valueText, cx, cy - r * 0.42, 17, PALETTE.gaugeInk, 'center', 800);
}

function drawCompassStrip(ctx, state, x, y, w) {
  panelBox(ctx, x, y, w, 44, 9);
  const hdg = headingDegrees(state.yaw);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, 38, 8); ctx.clip();
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const px = x + w / 2 + d * (w / 130);
    const label = deg === 0 || deg === 360 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(Math.round(deg / 10)).padStart(2, '0');
    hudText(ctx, label, px, y + 17, deg % 90 === 0 ? 19 : 14, deg % 90 === 0 ? PALETTE.lanternCore : '#c8d6f2', 'center');
    ctx.fillStyle = '#9fb4d8'; ctx.fillRect(px - 1, y + 30, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 40); ctx.lineTo(x + w / 2 - 8, y + 28); ctx.lineTo(x + w / 2 + 8, y + 28);
  ctx.closePath(); ctx.fill();
}

export function drawInstrumentPanel(ctx, state) {
  const y = VIEW.height - 118;
  const grad = ctx.createLinearGradient(0, y, 0, VIEW.height);
  grad.addColorStop(0, 'rgba(29,34,46,0.94)');
  grad.addColorStop(1, 'rgba(13,16,24,0.97)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, VIEW.width, 118);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(0, y, VIEW.width, 3);
  // Rivets along the panel edge.
  ctx.fillStyle = '#5a6a8a';
  for (let x = 24; x < VIEW.width; x += 64) { ctx.beginPath(); ctx.arc(x, y + 12, 3, 0, Math.PI * 2); ctx.fill(); }

  const cy = y + 66, r = 43;
  drawGauge(ctx, 92, cy, r, 'ALTITUDE ft', Math.round(state.y * 3.28084).toLocaleString('en-US'),
    (state.y * 3.28084) / 4000, PALETTE.gaugeAmber);
  drawGauge(ctx, 216, cy, r, 'AIRSPEED kt', String(Math.round(state.speedKt)),
    state.speedKt / 180, state.stalled ? PALETTE.gaugeRed : PALETTE.gaugeGreen);
  // Artificial horizon.
  const hx = 340, hy = cy;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-state.roll);
  ctx.fillStyle = '#3a6ea8'; ctx.fillRect(-r, -r + state.pitch * 70, r * 2, r);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r, state.pitch * 70, r * 2, r);
  ctx.fillStyle = '#fff3d6'; ctx.fillRect(-r, state.pitch * 70 - 1.5, r * 2, 3);
  ctx.restore();
  ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = PALETTE.lantern; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 7); ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 30, hy);
  ctx.stroke();
  hudText(ctx, 'ATTITUDE', hx, hy + r * 0.62, 11, '#9fb4d8', 'center');

  drawCompassStrip(ctx, state, 452, y + 24, 376);

  // Throttle quadrant and fuel bar.
  hudText(ctx, 'THROTTLE', 884, y + 32, 13, '#9fb4d8', 'left');
  panelBox(ctx, 884, y + 46, 150, 20, 6);
  ctx.fillStyle = PALETTE.gaugeAmber;
  ctx.beginPath(); ctx.roundRect(887, y + 49, 144 * state.throttle, 14, 5); ctx.fill();
  hudText(ctx, `${Math.round(state.throttle * 100)}%`, 1046, y + 56, 16, PALETTE.gaugeInk, 'left', 800);
  hudText(ctx, 'FUEL', 884, y + 82, 13, '#9fb4d8', 'left');
  panelBox(ctx, 884, y + 94, 150, 16, 6);
  ctx.fillStyle = state.fuel < 22 ? PALETTE.gaugeRed : PALETTE.gaugeGreen;
  ctx.beginPath(); ctx.roundRect(887, y + 97, 144 * clamp(state.fuel / 100, 0, 1), 10, 5); ctx.fill();
  hudText(ctx, `${Math.round(state.fuel)}%`, 1046, y + 102, 15, PALETTE.gaugeInk, 'left', 800);

  // Warning lamps.
  const lamps = [
    ['STALL', state.stalled, PALETTE.gaugeRed],
    ['FUEL', state.fuel < 22, PALETTE.gaugeAmber],
    ['GEAR', true, PALETTE.gaugeGreen],
    ['POST', state.ringIndex >= RINGS.length, PALETTE.gaugeGreen],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const lx = 1128, ly = y + 34 + i * 21;
    ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.fillStyle = on ? colour : '#2c3346'; ctx.fill();
    if (on) { ctx.fillStyle = colour + '33'; ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.fill(); }
    hudText(ctx, label, lx + 15, ly, 13, on ? PALETTE.gaugeInk : '#66738f', 'left');
  });
}

export function drawMinimap(ctx, state) {
  const x = VIEW.width - 196, y = 96, w = 178, h = 178;
  panelBox(ctx, x, y, w, h, 12);
  const mapX = (wx) => x + w / 2 + wx * 0.027;
  const mapY = (wz) => y + h / 2 - (wz - 450) * 0.027;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 10); ctx.clip();
  ctx.fillStyle = 'rgba(13,79,92,0.85)'; ctx.fillRect(x, y, w, h);
  for (const island of ISLANDS) {
    ctx.beginPath();
    island.shape.forEach((f, i) => {
      const a = (i / island.shape.length) * Math.PI * 2;
      const px = mapX(island.x + Math.cos(a) * island.radius * f);
      const py = mapY(island.z + Math.sin(a) * island.radius * f);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = island.kind === 'volcano' ? '#8a5a3a' : '#2e8b57';
    ctx.fill();
  }
  ctx.strokeStyle = '#f7ead2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(mapX(RUNWAY.x), mapY(RUNWAY.zStart)); ctx.lineTo(mapX(RUNWAY.x), mapY(RUNWAY.zEnd)); ctx.stroke();
  RINGS.forEach((ring, i) => {
    ctx.beginPath(); ctx.arc(mapX(ring.x), mapY(ring.z), i === state.ringIndex ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = i < state.ringIndex ? PALETTE.ringDone : i === state.ringIndex ? PALETTE.lantern : 'rgba(255,200,140,0.6)';
    ctx.fill();
    if (i === state.ringIndex) { ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2; ctx.stroke(); }
  });
  ctx.save();
  ctx.translate(mapX(state.x), mapY(state.z)); ctx.rotate(state.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 8); ctx.lineTo(0, 4); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  hudText(ctx, 'EMBER ISLES', x + w / 2, y + 14, 12, PALETTE.lanternCore, 'center');
}

export function drawMessageBanner(ctx, state) {
  if (!state.message || state.elapsed > state.messageUntil) return;
  const w = 620;
  panelBox(ctx, (VIEW.width - w) / 2, 96, w, 46, 23);
  hudText(ctx, state.message, VIEW.width / 2, 119, 21, PALETTE.lanternCore, 'center');
}

export function drawTitleOverlay(ctx, compact) {
  if (compact) {
    panelBox(ctx, 18, 92, 470, 86, 14);
    hudText(ctx, MISSION_TEXT.title, 40, 122, 34, PALETTE.lanternCore, 'left', 800);
    hudText(ctx, MISSION_TEXT.subtitle, 40, 154, 16, '#ffe3c2', 'left', 600);
    return;
  }
  ctx.fillStyle = 'rgba(18,14,34,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height - 118);
  hudText(ctx, MISSION_TEXT.title, VIEW.width / 2, 128, 72, PALETTE.lanternCore, 'center', 800);
  hudText(ctx, MISSION_TEXT.subtitle, VIEW.width / 2, 178, 24, '#ffe3c2', 'center', 600);
  panelBox(ctx, VIEW.width / 2 - 360, 216, 720, 148, 16);
  hudText(ctx, MISSION_TEXT.brief, VIEW.width / 2, 248, 19, PALETTE.hudInk, 'center', 600);
  hudText(ctx, 'W/S or mouse — pitch      A/D — bank & turn      Shift / Ctrl — throttle', VIEW.width / 2, 286, 19, '#ffd9a8', 'center');
  hudText(ctx, 'Space — boost    C — camera    P — pause    R — restart    M — mute', VIEW.width / 2, 316, 19, '#ffd9a8', 'center');
  hudText(ctx, 'Press ENTER or click to take off', VIEW.width / 2, 402, 27, '#ffffff', 'center', 800);
}

export function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(18,14,34,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height - 118);
  const won = state.mode === 'landed';
  hudText(ctx, won ? 'POST DELIVERED' : 'DOWN IN THE DUSK', VIEW.width / 2, 150, 60,
    won ? PALETTE.ringDone : PALETTE.gaugeRed, 'center', 800);
  hudText(ctx, won ? state.landingGrade : state.crashReason, VIEW.width / 2, 202, 25, '#ffe3c2', 'center', 600);
  panelBox(ctx, VIEW.width / 2 - 280, 238, 560, 150, 16);
  hudText(ctx, `Lanterns threaded   ${state.ringIndex} / ${RINGS.length}`, VIEW.width / 2, 272, 22, PALETTE.hudInk, 'center');
  hudText(ctx, `Flight time   ${formatClock(state.elapsed)}      Fuel left   ${Math.round(state.fuel)}%`, VIEW.width / 2, 308, 22, PALETTE.hudInk, 'center');
  hudText(ctx, `SCORE   ${state.score.toLocaleString('en-US')}`, VIEW.width / 2, 348, 32, PALETTE.lanternCore, 'center', 800);
  hudText(ctx, 'Press R or ENTER to fly again', VIEW.width / 2, 428, 24, '#ffffff', 'center', 800);
}

export function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(18,14,34,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height - 118);
  hudText(ctx, 'PAUSED', VIEW.width / 2, 260, 56, PALETTE.lanternCore, 'center', 800);
  hudText(ctx, 'Press P to keep flying', VIEW.width / 2, 314, 22, '#ffe3c2', 'center', 600);
}
