// Flight model and mission rules: throttle, banked turns, stall, wind, fuel,
// lantern-ring threading, terrain collision and the landing judgement.
import { FLIGHT, SCORE, clamp, lerp, wrapAngle } from './config.js';
import { RINGS, RUNWAY, START, clampToWorld, distanceToRing, isOverRunway, terrainHeightAt } from './world.js';

export function createFlightState() {
  return {
    mode: 'title',            // title | flying | paused | crashed | landed
    x: START.x, y: START.y, z: START.z,
    yaw: START.yaw, pitch: 0.02, roll: 0,
    speedKt: START.speedKt, throttle: START.throttle,
    fuel: 100, hull: 100, score: 0, elapsed: 0,
    ringIndex: 0, ringsFlown: [], message: '', messageUntil: 0,
    windKt: 7, windFromRad: 2.4, stalled: false, camera: 'chase',
    landingGrade: '', crashReason: '', propAngle: 0, shake: 0,
  };
}

export function resetFlight(state) {
  Object.assign(state, createFlightState(), { mode: 'flying' });
  return state;
}

function applyControls(state, input, dt) {
  const rollTarget = input.roll * FLIGHT.maxBankRad;
  state.roll = lerp(state.roll, rollTarget, 1 - Math.exp(-3.2 * dt));
  const pitchInput = input.pitch + (input.mouseActive ? input.mousePitch : 0);
  state.pitch = clamp(state.pitch + pitchInput * FLIGHT.pitchRateRad * dt,
    -FLIGHT.maxPitchRad, FLIGHT.maxPitchRad);
  if (!input.pitch && !input.mouseActive) state.pitch = lerp(state.pitch, 0.015, 1 - Math.exp(-0.7 * dt));
  state.throttle = clamp(state.throttle + input.throttleDelta * dt, FLIGHT.minThrottle, FLIGHT.maxThrottle);
  if (input.boost) state.throttle = clamp(state.throttle + 0.9 * dt, 0, 1);
}

function applyAerodynamics(state, dt) {
  // Engine thrust versus drag and the gravity cost of climbing or diving.
  const thrust = state.throttle * 46 - (state.fuel <= 0 ? 46 : 0);
  const drag = 0.0016 * state.speedKt * state.speedKt + 4;
  const gravityAlongPath = -Math.sin(state.pitch) * 38;
  state.speedKt = clamp(state.speedKt + (thrust - drag + gravityAlongPath) * dt, 18, FLIGHT.maxSpeedKt);
  state.stalled = state.speedKt < FLIGHT.stallSpeedKt;
  if (state.stalled) state.pitch = lerp(state.pitch, -0.34, 1 - Math.exp(-1.6 * dt));
  // A banked wing turns the nose; authority fades as the wing stalls.
  const authority = clamp(state.speedKt / 95, 0.25, 1.15);
  state.yaw = wrapAngle(state.yaw + Math.sin(state.roll) * FLIGHT.turnRateRad * authority * dt);
  state.fuel = clamp(state.fuel - state.throttle * FLIGHT.fuelBurnPerSecond * dt, 0, 100);
}

function integratePosition(state, dt) {
  const metresPerSecond = state.speedKt * 0.5144;
  const windX = Math.sin(state.windFromRad + Math.PI) * state.windKt * 0.5144;
  const windZ = Math.cos(state.windFromRad + Math.PI) * state.windKt * 0.5144;
  const prevY = state.y;
  state.x += (Math.sin(state.yaw) * Math.cos(state.pitch) * metresPerSecond + windX) * dt;
  state.z += (Math.cos(state.yaw) * Math.cos(state.pitch) * metresPerSecond + windZ) * dt;
  state.y += Math.sin(state.pitch) * metresPerSecond * dt - (state.stalled ? 13 * dt : 0);
  state.sinkFpm = (state.y - prevY) / Math.max(dt, 0.001) * 196.85;
  clampToWorld(state);
  state.propAngle = (state.propAngle + dt * (6 + state.throttle * 55)) % (Math.PI * 2);
}

export function currentTarget(state) {
  if (state.ringIndex < RINGS.length) return RINGS[state.ringIndex];
  return { x: RUNWAY.x, y: RUNWAY.altitude + 30, z: RUNWAY.thresholdZ + 120, label: 'Land on Ember Field' };
}

function checkRingThreading(state, events) {
  if (state.ringIndex >= RINGS.length) return;
  const ring = RINGS[state.ringIndex];
  const dist = distanceToRing(state, ring);
  if (dist <= FLIGHT.ringRadiusM) {
    const centreBonus = dist <= 16 ? SCORE.centreBonus : dist <= 30 ? 200 : 0;
    state.score += SCORE.perRing + centreBonus;
    state.ringsFlown.push(ring.number);
    state.ringIndex += 1;
    state.message = centreBonus
      ? `Lantern ${ring.number} threaded dead-centre  +${SCORE.perRing + centreBonus}`
      : `Lantern ${ring.number} delivered  +${SCORE.perRing}`;
    state.messageUntil = state.elapsed + 3.2;
    events.push(state.ringIndex >= RINGS.length ? 'all-rings' : 'ring');
  }
}

function judgeTouchdown(state, groundY, events) {
  const onRunway = isOverRunway(state.x, state.z);
  const headingError = Math.abs(wrapAngle(state.yaw - RUNWAY.headingRad));
  const gentle = state.speedKt <= FLIGHT.runwayTouchdownMaxKt &&
    Math.abs(state.sinkFpm || 0) <= FLIGHT.runwayTouchdownMaxSinkFpm && Math.abs(state.roll) < 0.35;
  if (onRunway && state.ringIndex >= RINGS.length && headingError < 0.5 && gentle) {
    const smooth = state.speedKt <= 82 && Math.abs(state.sinkFpm || 0) <= 420;
    state.score += SCORE.landingBonus + (smooth ? SCORE.smoothLandingBonus : 0) +
      Math.round(state.fuel * SCORE.fuelBonusPerPercent) +
      Math.max(0, SCORE.parSeconds - Math.floor(state.elapsed)) * SCORE.timeBonusPerSecondLeft;
    state.landingGrade = smooth ? 'Silk-smooth dusk landing' : 'Firm but safe arrival';
    state.mode = 'landed';
    events.push('landed');
    return;
  }
  state.mode = 'crashed';
  state.shake = 1;
  state.crashReason = groundY <= 2 ? 'Ditched in the Ember Sea'
    : onRunway && state.ringIndex < RINGS.length ? 'Landed before the post was delivered'
    : onRunway ? 'Too fast or too steep for the strip'
    : 'Clipped the island hillside';
  events.push('crashed');
}

function checkGroundContact(state, events) {
  const groundY = terrainHeightAt(state.x, state.z);
  state.groundY = groundY;
  state.aglFt = Math.max(0, (state.y - groundY) * 3.28084);
  if (state.y <= groundY + 3.2) {
    state.y = groundY + 3.2;
    judgeTouchdown(state, groundY, events);
  }
}

export function stepFlight(state, input, dt) {
  const events = [];
  if (state.mode !== 'flying') return events;
  state.elapsed += dt;
  applyControls(state, input, dt);
  applyAerodynamics(state, dt);
  integratePosition(state, dt);
  checkRingThreading(state, events);
  if (state.mode === 'flying') checkGroundContact(state, events);
  if (state.fuel <= 0 && state.mode === 'flying' && state.elapsed > 2) {
    state.message = 'Tank dry — glide for the strip!';
    state.messageUntil = state.elapsed + 2.5;
  }
  return events;
}

// Pure helpers exported for the headless logic test.
export function simulateSeconds(state, input, seconds, step = 1 / 60) {
  const events = [];
  for (let t = 0; t < seconds; t += step) events.push(...stepFlight(state, input, step));
  return events;
}
export const IDLE_INPUT = { roll: 0, pitch: 0, throttleDelta: 0, boost: false, mouseActive: false, mousePitch: 0 };
