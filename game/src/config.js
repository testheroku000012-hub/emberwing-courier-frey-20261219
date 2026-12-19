// Emberwing Courier — shared tuning: canvas size, flight model limits, scoring and palette.
export const VIEW = { width: 1280, height: 720, focal: 700, horizonLift: 0.46 };

export const FLIGHT = {
  stallSpeedKt: 52,        // below this the wing stops holding the courier up
  cruiseSpeedKt: 118,
  maxSpeedKt: 168,
  minThrottle: 0,
  maxThrottle: 1,
  turnRateRad: 0.62,       // heading change at full bank, radians per second
  pitchRateRad: 0.55,
  maxBankRad: 0.95,
  maxPitchRad: 0.52,
  fuelBurnPerSecond: 0.55, // percent of tank at full throttle
  ringRadiusM: 46,
  runwayTouchdownMaxKt: 98,
  runwayTouchdownMaxSinkFpm: 900,
};

export const SCORE = {
  perRing: 1000,
  centreBonus: 500,        // threading the middle of a lantern ring
  landingBonus: 2500,
  smoothLandingBonus: 1200,
  fuelBonusPerPercent: 18,
  timeBonusPerSecondLeft: 6,
  parSeconds: 300,
};

export const PALETTE = {
  skyTop: '#2b3a6e', skyMid: '#7a4a7e', skyLow: '#e2703a', skyGlow: '#ffb347',
  sunCore: '#ffe9b0', seaDeep: '#0d4f5c', seaShallow: '#1b8a8f', seaSparkle: '#ffd9a0',
  sand: '#e8c98a', grassLow: '#3e9e57', grassHigh: '#1f6e3e', rock: '#6b5a52',
  volcanoAsh: '#4a3f3d', lavaGlow: '#ff7a26', villageWall: '#f3e2c2', villageRoof: '#b8452c',
  lantern: '#ff9a2e', lanternCore: '#ffe3ae', ringDone: '#57d977',
  planeRed: '#c22f2f', planeCream: '#f7ead2', planeDark: '#33272a',
  panel: '#1d222e', panelEdge: '#39435a', gaugeFace: '#10141f', gaugeInk: '#e8f2ff',
  gaugeAmber: '#ffb347', gaugeGreen: '#57d977', gaugeRed: '#ff5a4e', hudInk: '#fff6e6',
};

export const MISSION_TEXT = {
  title: 'EMBERWING COURIER',
  subtitle: 'Fly the lantern post between the Ember Isles at dusk',
  brief: 'Thread every glowing lantern ring in order, then land on the home strip before the fuel runs dry.',
};

export function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDegrees(yawRad) {
  const deg = Math.round(((yawRad * 180 / Math.PI) % 360 + 360) % 360);
  return deg === 0 ? 360 : deg;
}
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
// Deterministic pseudo-random from an integer seed, so scenery and screenshots never shuffle.
export function seededRandom(seed) {
  let state = (seed * 2654435761) >>> 0;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
