// Pseudo-3D dusk renderer: perspective projection of the Ember Isles, sea sparkle,
// terraced islands, volcano smoke, villages, lighthouse, runway and lantern rings.
import { PALETTE, VIEW, clamp, lerp } from './config.js';
import { CLOUDS, HOUSES, ISLANDS, LIGHTHOUSE, PALMS, RINGS, RUNWAY, SEA_SPARKLES, VOLCANO, terrainHeightAt } from './world.js';

export function makeCamera(state) {
  const chase = state.camera !== 'cockpit';
  const back = chase ? 42 : 2, lift = chase ? 15 : 5;
  const yaw = state.yaw, pitch = state.pitch * 0.55 - 0.045;
  const cam = {
    x: state.x - Math.sin(yaw) * back, y: state.y + lift, z: state.z - Math.cos(yaw) * back,
    yaw, pitch, roll: state.roll * 0.35,
  };
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  cam.fwd = { x: sy * cp, y: sp, z: cy * cp };
  cam.right = { x: cy, y: 0, z: -sy };
  cam.up = { x: -sy * sp, y: cp, z: -cy * sp };
  return cam;
}

export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const cz = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  if (cz < 3) return null;
  const cxr = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cyr = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  const rollCos = Math.cos(-cam.roll), rollSin = Math.sin(-cam.roll);
  const rx = cxr * rollCos - cyr * rollSin, ry = cxr * rollSin + cyr * rollCos;
  return {
    x: VIEW.width / 2 + (rx / cz) * VIEW.focal,
    y: VIEW.height * VIEW.horizonLift - (ry / cz) * VIEW.focal,
    depth: cz, scale: VIEW.focal / cz,
  };
}

function polygon(ctx, pts, fill) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawSkyAndSun(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height * 0.72);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.42, PALETTE.skyMid);
  grad.addColorStop(0.74, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.skyGlow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Early stars in the indigo band.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173.3) % VIEW.width, sy2 = (i * 97.7) % 190;
    ctx.globalAlpha = 0.25 + 0.55 * ((i * 37) % 10) / 10;
    ctx.fillRect(sx, sy2, 2, 2);
  }
  ctx.globalAlpha = 1;
  // The low sun, fixed over the western sea.
  const sun = project(cam, cam.x - 5200, 330, cam.z + 2600);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 300);
    glow.addColorStop(0, 'rgba(255,233,176,0.95)');
    glow.addColorStop(0.18, 'rgba(255,179,71,0.55)');
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 300, sun.y - 300, 600, 600);
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sunCore; ctx.fill();
  }
  void time;
}

export function drawClouds(ctx, cam) {
  for (const cloud of CLOUDS) {
    const p = project(cam, cloud.x, cloud.y, cloud.z);
    if (!p || p.x < -500 || p.x > VIEW.width + 500) continue;
    const w = cloud.scale * p.scale * 1.55, h = w * 0.2;
    ctx.fillStyle = 'rgba(255,183,140,0.2)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x + (i - 1.5) * w * 0.24, p.y + Math.sin(cloud.seed * 9 + i) * h * 0.4,
        w * (0.34 - i * 0.04), h * (1 - i * 0.13), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(122,74,126,0.28)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + h * 0.55, w * 0.52, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSea(ctx, cam, time) {
  // Camera-relative sea quad: far edge at the horizon, near edge under the camera.
  const seaPoint = (forward, side) => project(cam,
    cam.x + cam.fwd.x * forward + cam.right.x * side, 0,
    cam.z + cam.fwd.z * forward + cam.right.z * side);
  const corners = [seaPoint(7200, -7200), seaPoint(7200, 7200), seaPoint(24, 3400), seaPoint(24, -3400)]
    .filter(Boolean);
  const grad = ctx.createLinearGradient(0, VIEW.height * 0.34, 0, VIEW.height);
  grad.addColorStop(0, '#2a7f8c');
  grad.addColorStop(0.35, PALETTE.seaShallow);
  grad.addColorStop(1, PALETTE.seaDeep);
  polygon(ctx, corners.length === 4 ? [corners[0], corners[1], corners[2], corners[3]] : corners, grad);
  // Dusk glitter: short bright strokes scattered on the water.
  ctx.lineCap = 'round';
  for (const s of SEA_SPARKLES) {
    const p = project(cam, s.x, 0.6, s.z);
    if (!p || p.depth > 4200 || p.x < -40 || p.x > VIEW.width + 40 || p.y < 0 || p.y > VIEW.height) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + s.seed * 40));
    ctx.strokeStyle = `rgba(255,205,140,${(0.5 * twinkle * clamp(900 / p.depth, 0.15, 1)).toFixed(3)})`;
    ctx.lineWidth = clamp(p.scale * 1.6, 1, 3.2);
    const len = clamp(p.scale * (14 + s.seed * 26), 4, 46);
    ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
  }
}

function islandLayerPoints(cam, island, level) {
  const pts = [];
  const shrink = Math.pow(1 - level, island.kind === 'volcano' ? 0.72 : 0.92);
  const y = island.height * level;
  for (let i = 0; i < island.shape.length; i++) {
    const a = (i / island.shape.length) * Math.PI * 2;
    const r = island.radius * island.shape[i] * Math.max(shrink, 0.035);
    const p = project(cam, island.x + Math.cos(a) * r, y, island.z + Math.sin(a) * r);
    if (!p) return null;
    pts.push(p);
  }
  return pts;
}

function shadeColour(colour, factor) {
  const m = colour.match(/\d+/g);
  if (!m) return colour;
  const [r, g, b] = m.map(Number);
  const hex = colour.startsWith('#')
    ? [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)]
    : [r, g, b];
  return `rgb(${hex.map((v) => Math.round(clamp(v * factor, 0, 255))).join(',')})`;
}

function islandColour(island, level) {
  if (island.kind === 'volcano') {
    if (level > 0.86) return PALETTE.volcanoAsh;
    if (level > 0.55) return mixColour('#7a4a3a', PALETTE.volcanoAsh, (level - 0.55) / 0.31);
    return mixColour(PALETTE.grassLow, '#7a5a3a', level / 0.55);
  }
  if (level < 0.05) return PALETTE.sand;
  if (level < 0.45) return mixColour(PALETTE.grassLow, '#57b96a', level / 0.45);
  if (level < 0.8) return mixColour('#57b96a', PALETTE.grassHigh, (level - 0.45) / 0.35);
  return mixColour(PALETTE.grassHigh, PALETTE.rock, (level - 0.8) / 0.2);
}

export function drawIsland(ctx, cam, island) {
  // Foaming shoreline first, then terraced contour layers up to the summit.
  const foam = islandLayerPoints(cam, island, 0.004);
  if (foam) {
    ctx.save(); ctx.globalAlpha = 0.55;
    polygon(ctx, foam.map((p) => ({ x: p.x, y: p.y + 3 })), '#eafcff');
    ctx.restore();
  }
  const layers = island.kind === 'volcano' ? 15 : 11;
  const layerPts = [];
  for (let i = 0; i <= layers; i++) layerPts.push(islandLayerPoints(cam, island, i / layers));
  // Solid side walls between contour layers, shaded by which way each facet faces,
  // so tall islands (Mount Ember) read as one massif instead of stacked rings.
  for (let i = 0; i < layers; i++) {
    const lower = layerPts[i], upper = layerPts[i + 1];
    if (!lower || !upper) continue;
    const base = islandColour(island, i / layers);
    for (let j = 0; j < lower.length; j++) {
      const k = (j + 1) % lower.length;
      const a = (j / lower.length) * Math.PI * 2;
      const shade = 0.78 + 0.22 * Math.cos(a - 2.2); // dusk sun from the west
      const facet = shadeColour(base, shade);
      polygon(ctx, [lower[j], lower[k], upper[k], upper[j]], facet);
      ctx.strokeStyle = facet; ctx.lineWidth = 1.6; ctx.stroke(); // seal anti-alias seams
    }
  }
  const summit = layerPts[layers];
  if (summit) polygon(ctx, summit, islandColour(island, 1));
  if (island.kind === 'volcano') {
    const crater = project(cam, island.x, island.height + 2, island.z);
    if (crater) {
      const r = clamp(58 * crater.scale, 3, 60);
      const glow = ctx.createRadialGradient(crater.x, crater.y, 1, crater.x, crater.y, r * 2.2);
      glow.addColorStop(0, 'rgba(255,190,90,0.95)');
      glow.addColorStop(0.4, 'rgba(255,122,38,0.75)');
      glow.addColorStop(1, 'rgba(255,80,30,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(crater.x, crater.y, r * 2.2, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.lavaGlow;
      ctx.beginPath(); ctx.ellipse(crater.x, crater.y, r, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawVolcanoSmoke(ctx, cam, time) {
  for (let i = 0; i < 16; i++) {
    const rise = ((time * 14 + i * 47) % 340);
    const p = project(cam, VOLCANO.x + rise * 0.55 + Math.sin(i * 2.1 + time * 0.4) * 18,
      VOLCANO.craterY + 24 + rise, VOLCANO.z - rise * 0.18);
    if (!p) continue;
    const r = clamp((20 + rise * 0.24) * p.scale, 2, 90);
    ctx.fillStyle = `rgba(70,58,66,${(0.34 * (1 - rise / 380)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,170,110,${(0.16 * (1 - rise / 380)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.25, r * 0.62, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHouse(ctx, cam, house) {
  const p = project(cam, house.x, house.y, house.z);
  if (!p || p.depth > 2600) return;
  const w = clamp(17 * p.scale, 2, 30), h = w * 0.78;
  ctx.fillStyle = PALETTE.villageWall;
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = PALETTE.villageRoof;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.62); ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath(); ctx.fill();
  if (w > 6) {
    ctx.fillStyle = '#ffd873';
    ctx.fillRect(p.x - w * 0.28, p.y - h * 0.62, w * 0.2, h * 0.3);
    ctx.fillRect(p.x + w * 0.1, p.y - h * 0.62, w * 0.2, h * 0.3);
  }
}

function drawPalm(ctx, cam, palm) {
  const p = project(cam, palm.x, palm.y, palm.z);
  if (!p || p.depth > 2200) return;
  const h = clamp(15 * p.scale, 2, 30);
  ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = clamp(h * 0.1, 1, 3);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + h * 0.14, p.y - h * 0.6, p.x + h * 0.3, p.y - h); ctx.stroke();
  ctx.strokeStyle = '#2e8b4f'; ctx.lineWidth = clamp(h * 0.09, 1, 2.6);
  for (let i = 0; i < 5; i++) {
    const a = -0.4 - i * 0.55;
    ctx.beginPath(); ctx.moveTo(p.x + h * 0.3, p.y - h);
    ctx.quadraticCurveTo(p.x + h * 0.3 + Math.cos(a) * h * 0.55, p.y - h + Math.sin(a) * h * 0.4 - h * 0.18,
      p.x + h * 0.3 + Math.cos(a) * h * 0.85, p.y - h + Math.sin(a) * h * 0.55 + h * 0.16);
    ctx.stroke();
  }
}

export function drawLighthouse(ctx, cam, time) {
  const base = project(cam, LIGHTHOUSE.x, LIGHTHOUSE.baseY, LIGHTHOUSE.z);
  if (!base || base.depth > 3400) return;
  const h = clamp(LIGHTHOUSE.height * base.scale, 6, 190);
  const w = h * 0.2;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#c22f2f' : '#f7ead2';
    const y0 = base.y - (h / 5) * i, y1 = base.y - (h / 5) * (i + 1);
    const w0 = w * (1 - i * 0.07), w1 = w * (1 - (i + 1) * 0.07);
    polygon(ctx, [
      { x: base.x - w0 / 2, y: y0 }, { x: base.x + w0 / 2, y: y0 },
      { x: base.x + w1 / 2, y: y1 }, { x: base.x - w1 / 2, y: y1 },
    ], ctx.fillStyle);
  }
  const lampY = base.y - h;
  const beamAngle = time * 0.55;
  const beamLen = h * 3.4;
  const beam = ctx.createLinearGradient(base.x, lampY, base.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24);
  beam.addColorStop(0, 'rgba(255,236,170,0.5)');
  beam.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(base.x, lampY);
  ctx.lineTo(base.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24 - h * 0.16);
  ctx.lineTo(base.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24 + h * 0.16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(base.x, lampY, Math.max(3, w * 0.34), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33272a';
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.42, lampY - w * 0.3); ctx.lineTo(base.x, lampY - w * 0.95); ctx.lineTo(base.x + w * 0.42, lampY - w * 0.3);
  ctx.closePath(); ctx.fill();
}

export function drawRunway(ctx, cam, time, lit) {
  const hw = RUNWAY.width / 2, y = RUNWAY.altitude + 1.2;
  const corners = [
    project(cam, RUNWAY.x - hw, y, RUNWAY.zStart), project(cam, RUNWAY.x + hw, y, RUNWAY.zStart),
    project(cam, RUNWAY.x + hw, y, RUNWAY.zEnd), project(cam, RUNWAY.x - hw, y, RUNWAY.zEnd),
  ];
  if (corners.some((p) => !p)) return;
  polygon(ctx, corners, '#2e3138');
  polygon(ctx, corners.map((p, i) => ({ x: p.x + (i % 2 ? 3 : -3), y: p.y })), 'rgba(0,0,0,0)');
  // Centreline dashes and threshold piano keys.
  ctx.strokeStyle = '#f7ead2'; ctx.lineCap = 'butt';
  for (let z = RUNWAY.zStart + 46; z < RUNWAY.zEnd - 30; z += 74) {
    const a = project(cam, RUNWAY.x, y + 0.4, z), b = project(cam, RUNWAY.x, y + 0.4, z + 38);
    if (!a || !b) continue;
    ctx.lineWidth = clamp(a.scale * 3.4, 1, 9);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const a = project(cam, RUNWAY.x + i * 6.2, y + 0.4, RUNWAY.zStart + 14);
    const b = project(cam, RUNWAY.x + i * 6.2, y + 0.4, RUNWAY.zStart + 58);
    if (!a || !b) continue;
    ctx.lineWidth = clamp(a.scale * 3, 1, 8);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Amber edge lights, brighter once the strip is the target.
  for (let z = RUNWAY.zStart; z <= RUNWAY.zEnd; z += 55) {
    for (const side of [-1, 1]) {
      const p = project(cam, RUNWAY.x + side * (hw + 4), y + 2, z);
      if (!p) continue;
      const r = clamp(p.scale * 3.4, 1.4, 7) * (lit ? 1.35 : 1);
      const pulse = 0.75 + 0.25 * Math.sin(time * 3 + z * 0.05);
      ctx.fillStyle = `rgba(255,179,71,${(0.9 * pulse).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,150,0.28)';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Approach light bar south of the threshold.
  for (let i = -4; i <= 4; i++) {
    const p = project(cam, RUNWAY.x + i * 9, y + 3, RUNWAY.zStart - 46);
    if (!p) continue;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 3, 1.4, 6), 0, Math.PI * 2); ctx.fill();
  }
}

export function drawLanternRing(ctx, cam, ring, state, time) {
  const done = ring.index < state.ringIndex;
  const active = ring.index === state.ringIndex;
  const centre = project(cam, ring.x, ring.y, ring.z);
  if (!centre || centre.depth > 5200) return;
  const next = RINGS[Math.min(ring.index + 1, RINGS.length - 1)];
  const prev = RINGS[Math.max(ring.index - 1, 0)];
  let dirX = next.x - prev.x, dirZ = next.z - prev.z;
  const len = Math.hypot(dirX, dirZ) || 1; dirX /= len; dirZ /= len;
  const sideX = dirZ, sideZ = -dirX;
  const radius = 46;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const p = project(cam,
      ring.x + sideX * Math.cos(a) * radius,
      ring.y + Math.sin(a) * radius,
      ring.z + sideZ * Math.cos(a) * radius);
    if (!p) return;
    pts.push(p);
  }
  const farAhead = !done && ring.index > state.ringIndex + 2;
  if (farAhead) return; // later lanterns wait their turn; minimap + arrow still guide
  const colour = done ? PALETTE.ringDone : active ? PALETTE.lantern : 'rgba(255,170,90,0.55)';
  const baseWidth = clamp(centre.scale * 7, 2, 15);
  ctx.lineJoin = 'round';
  for (const [widthMul, alpha] of [[3.4, 0.16], [1.9, 0.32], [1, 0.98]]) {
    ctx.strokeStyle = colour; ctx.globalAlpha = alpha * (done ? 0.16 : farAhead ? 0.38 : 1);
    ctx.lineWidth = baseWidth * widthMul * (active ? 1 + 0.1 * Math.sin(time * 4) : 1);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Lantern beads strung around the hoop (faint once the lantern is delivered).
  ctx.globalAlpha = done ? 0.25 : farAhead ? 0.45 : 1;
  for (let i = 0; i < 12; i++) {
    const p = pts[Math.floor(i * 40 / 12)];
    const r = clamp(centre.scale * 5.2, 1.6, 9);
    ctx.fillStyle = done ? '#b8ffd0' : PALETTE.lanternCore;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.3)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!done && centre.depth < 2400) {
    ctx.font = `700 ${clamp(centre.scale * 30, 13, 44)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(40,20,10,0.55)';
    ctx.fillText(String(ring.number), centre.x + 2, centre.y + 2);
    ctx.fillStyle = done ? '#d8ffe2' : '#fff3d6';
    ctx.fillText(String(ring.number), centre.x, centre.y);
  }
}

export function drawWorld(ctx, state, time) {
  const cam = makeCamera(state);
  drawSkyAndSun(ctx, cam, time);
  drawClouds(ctx, cam);
  drawSea(ctx, cam, time);
  const drawables = [];
  for (const island of ISLANDS) {
    drawables.push({
      depth: Math.hypot(island.x - cam.x, island.z - cam.z),
      draw: () => drawIsland(ctx, cam, island),
    });
  }
  drawables.push({ depth: Math.hypot(RUNWAY.x - cam.x, -950 - cam.z) - 70, draw: () => drawRunway(ctx, cam, time, state.ringIndex >= RINGS.length) });
  drawables.push({ depth: Math.hypot(LIGHTHOUSE.x - cam.x, LIGHTHOUSE.z - cam.z) - 30, draw: () => drawLighthouse(ctx, cam, time) });
  for (const house of HOUSES) drawables.push({ depth: Math.hypot(house.x - cam.x, house.z - cam.z) - 28, draw: () => drawHouse(ctx, cam, house) });
  for (const palm of PALMS) drawables.push({ depth: Math.hypot(palm.x - cam.x, palm.z - cam.z) - 28, draw: () => drawPalm(ctx, cam, palm) });
  for (const ring of RINGS) drawables.push({ depth: Math.hypot(ring.x - cam.x, ring.z - cam.z) - 8, draw: () => drawLanternRing(ctx, cam, ring, state, time) });
  drawables.sort((a, b) => b.depth - a.depth);
  for (const d of drawables) d.draw();
  drawVolcanoSmoke(ctx, cam, time);
  return cam;
}

export { terrainHeightAt };
