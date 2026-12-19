// The Ember Isles: island shapes, the lantern-ring postal route, the home runway,
// villages, lighthouse and the terrain-height field the physics collides with.
import { clamp, lerp, seededRandom, smoothstep } from './config.js';

function islandShape(seed, points = 30) {
  const rand = seededRandom(seed);
  const harmonics = [0, 1, 2, 3].map((k) => ({ k: k + 2, amp: 0.16 / (k + 1), phase: rand() * Math.PI * 2 }));
  const shape = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    let f = 1;
    for (const h of harmonics) f += h.amp * Math.sin(h.k * a + h.phase);
    shape.push(f);
  }
  return shape;
}

function makeIsland(name, x, z, radius, height, seed, kind) {
  return { name, x, z, radius, height, seed, kind, shape: islandShape(seed) };
}

export const ISLANDS = [
  makeIsland('Home Strip Isle', 0, -900, 560, 64, 11, 'home'),
  makeIsland('Mount Ember', -980, 380, 640, 430, 23, 'volcano'),
  makeIsland('Lantern Village Isle', 780, 180, 500, 155, 37, 'village'),
  makeIsland('Palm Crown Isle', 180, 1120, 440, 118, 41, 'palms'),
  makeIsland('West Twin', -520, 1420, 280, 96, 53, 'palms'),
  makeIsland('East Twin', 980, 1180, 320, 138, 59, 'village'),
  makeIsland('Far Ember Isle', -60, 2180, 720, 215, 67, 'palms'),
  makeIsland('South Reef Isle', -1150, -1050, 380, 88, 71, 'palms'),
  makeIsland('Gull Rock', 1150, -720, 300, 72, 83, 'rock'),
];

export const RUNWAY = {
  x: 0, zStart: -1280, zEnd: -620, width: 48, altitude: 64, headingRad: 0,
  thresholdZ: -1240, name: 'EMBER FIELD · RWY 36',
};

// The postal route: eight lantern rings flown in order, then home to the strip.
export const RINGS = [
  { x: 0, y: 300, z: -320, label: 'Home departure' },
  { x: 430, y: 345, z: 260, label: 'Lantern Village approach' },
  { x: 830, y: 305, z: 700, label: 'Lighthouse turn' },
  { x: 260, y: 365, z: 1180, label: 'Palm Crown crossing' },
  { x: -470, y: 330, z: 1460, label: 'West Twin gate' },
  { x: -880, y: 470, z: 830, label: 'Mount Ember shoulder' },
  { x: -680, y: 350, z: -140, label: 'Ember smoke drift' },
  { x: -340, y: 250, z: -980, label: 'Final lantern, turn for home' },
].map((ring, i) => ({ ...ring, index: i, number: i + 1 }));

export const START = { x: 0, y: 275, z: -1750, yaw: 0, speedKt: 112, throttle: 0.72 };

export const LIGHTHOUSE = { x: 1010, z: 430, baseY: 46, height: 92 };
export const VOLCANO = { x: -980, z: 380, craterY: 430 };

function islandHeightAt(island, x, z) {
  const dx = x - island.x, dz = z - island.z;
  const dist = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const idx = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
  const shapeIdx = Math.floor(idx * island.shape.length) % island.shape.length;
  const edge = island.radius * island.shape[shapeIdx];
  if (dist >= edge) return 0;
  const t = dist / edge;                       // 0 at summit, 1 at shoreline
  if (island.kind === 'volcano') return island.height * Math.pow(1 - t, 1.35);
  if (island.kind === 'home') return island.height * smoothstep(1, 0.45, t);
  return island.height * Math.pow(Math.cos(t * Math.PI * 0.5), 1.25);
}

export function terrainHeightAt(x, z) {
  let h = 0;
  for (const island of ISLANDS) h = Math.max(h, islandHeightAt(island, x, z));
  // Flatten the home strip so the runway sits on a level shelf.
  const runwayBlend = smoothstep(190, 70, Math.abs(x - RUNWAY.x)) *
    smoothstep(-1420, -1300, z) * smoothstep(-480, -600, z);
  if (runwayBlend > 0) h = lerp(h, RUNWAY.altitude, runwayBlend);
  return h;
}

export function isOverRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.width / 2 + 6 && z >= RUNWAY.zStart && z <= RUNWAY.zEnd;
}

// Village houses and palm trees are placed once, deterministically, on their islands.
function scatterOnIsland(island, count, seed, minT, maxT) {
  const rand = seededRandom(seed);
  const spots = [];
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const t = lerp(minT, maxT, rand());
    const x = island.x + Math.cos(a) * island.radius * t;
    const z = island.z + Math.sin(a) * island.radius * t;
    const y = terrainHeightAt(x, z);
    if (y > 6) spots.push({ x, y, z, seed: rand() });
  }
  return spots;
}

export const HOUSES = [
  ...scatterOnIsland(ISLANDS[2], 34, 101, 0.35, 0.82),
  ...scatterOnIsland(ISLANDS[5], 16, 103, 0.4, 0.8),
  ...scatterOnIsland(ISLANDS[0], 12, 107, 0.55, 0.85).filter((h) => Math.abs(h.x) > 130),
];
export const PALMS = [
  ...scatterOnIsland(ISLANDS[3], 42, 211, 0.25, 0.9),
  ...scatterOnIsland(ISLANDS[4], 24, 223, 0.25, 0.9),
  ...scatterOnIsland(ISLANDS[6], 46, 227, 0.3, 0.92),
  ...scatterOnIsland(ISLANDS[7], 26, 229, 0.25, 0.9),
  ...scatterOnIsland(ISLANDS[2], 20, 233, 0.45, 0.92),
  ...scatterOnIsland(ISLANDS[0], 18, 239, 0.5, 0.92).filter((p) => Math.abs(p.x) > 110),
];
export const CLOUDS = (() => {
  const rand = seededRandom(307);
  return Array.from({ length: 26 }, () => ({
    x: (rand() - 0.5) * 5200, y: 620 + rand() * 420, z: (rand() - 0.5) * 5200 + 500,
    scale: 130 + rand() * 220, seed: rand(),
  }));
})();
export const SEA_SPARKLES = (() => {
  const rand = seededRandom(401);
  return Array.from({ length: 420 }, () => ({
    x: (rand() - 0.5) * 5600, z: (rand() - 0.5) * 5600 + 400, seed: rand(),
  }));
})();

export function distanceToRing(plane, ring) {
  return Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
}
export function bearingTo(from, target) {
  return Math.atan2(target.x - from.x, target.z - from.z);
}
export function clampToWorld(plane) {
  plane.x = clamp(plane.x, -3400, 3400);
  plane.z = clamp(plane.z, -3400, 3800);
  plane.y = clamp(plane.y, 1, 1500); // low enough that sea/terrain contact can trigger
}
