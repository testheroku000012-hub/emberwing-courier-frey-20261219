// Emberwing Courier — game loop, screen flow and deterministic screenshot scenes.
// Fly the lantern post between the Ember Isles at dusk: thread eight glowing rings
// in order, mind fuel, wind and stall, then land on the lit home strip.
import { VIEW } from './config.js';
import { createFlightState, resetFlight, stepFlight } from './physics.js';
import { terrainHeightAt } from './world.js';
import { drawWorld } from './render.js';
import { drawCourierPlane, drawExhaustTrail } from './plane.js';
import {
  drawEndOverlay, drawInstrumentPanel, drawMessageBanner, drawMinimap,
  drawPausedOverlay, drawTitleOverlay, drawTopHud,
} from './hud.js';
import { FlightInput } from './input.js';
import { CourierAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = createFlightState();
const audio = new CourierAudio();
let shotScene = null;
let stallBeepAt = 0;

function placeForScreenshot(scene) {
  // Fixed, seeded scenes so the four screenshots always show the game at its best.
  const scenes = {
    start: { x: 180, y: 312, z: -1300, yaw: -0.22, pitch: 0.03, roll: -0.14, speedKt: 116, throttle: 0.74, ringIndex: 0, score: 0, fuel: 96, elapsed: 24, time: 6.4 },
    ring: { x: 520, y: 330, z: 300, yaw: 0.72, pitch: 0.02, roll: 0.3, speedKt: 121, throttle: 0.7, ringIndex: 2, score: 2400, fuel: 81, elapsed: 96, time: 11.2 },
    coast: { x: 650, y: 335, z: -1350, yaw: -0.92, pitch: -0.03, roll: -0.48, speedKt: 124, throttle: 0.64, ringIndex: 7, score: 7800, fuel: 45, elapsed: 224, time: 17.8 },
    landing: { x: 85, y: 165, z: -1820, yaw: -0.07, pitch: -0.06, roll: 0.04, speedKt: 84, throttle: 0.38, ringIndex: 8, score: 9400, fuel: 34, elapsed: 262, time: 23.5 },
  };
  const s = scenes[scene] || scenes.start;
  Object.assign(state, s, { mode: 'flying', camera: 'chase', message: '', ringsFlown: [] });
  state.propAngle = 0.7;
  state.groundY = terrainHeightAt(state.x, state.z);
  state.aglFt = Math.max(0, (state.y - state.groundY) * 3.28084);
  if (scene === 'landing') {
    state.message = 'All lanterns lit — final approach, Ember Field';
    state.messageUntil = state.elapsed + 99;
  }
  if (scene === 'ring') {
    state.message = 'Lantern 2 delivered  +1200';
    state.messageUntil = state.elapsed + 99;
  }
  return s.time;
}

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) shotScene = params.get('shot');
let sceneTime = shotScene ? placeForScreenshot(shotScene) : 0;
if (!shotScene) state.mode = 'title';

function handleAction(action) {
  audio.ensureStarted();
  if (action === 'primary') {
    if (state.mode === 'title' || state.mode === 'crashed' || state.mode === 'landed') resetFlight(state);
  } else if (action === 'restart') {
    resetFlight(state);
  } else if (action === 'pause') {
    if (state.mode === 'flying') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'flying';
  } else if (action === 'camera') {
    state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  } else if (action === 'mute') {
    audio.toggleMute();
  } else if (action === 'throttle-up') {
    state.throttle = Math.min(1, state.throttle + 0.08);
  } else if (action === 'throttle-down') {
    state.throttle = Math.max(0, state.throttle - 0.08);
  }
}
const input = new FlightInput(canvas, handleAction);

function reactToEvents(events) {
  for (const event of events) {
    if (event === 'ring') audio.playRingChime(state.message.includes('dead-centre'));
    if (event === 'all-rings') { audio.playRingChime(true); audio.playAllRingsFanfare(); }
    if (event === 'landed') audio.playLanding();
    if (event === 'crashed') audio.playCrash();
  }
}

function renderFrame(time) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    state.shake = Math.max(0, state.shake - 0.02);
  }
  drawWorld(ctx, state, time);
  drawExhaustTrail(ctx, state, time);
  drawCourierPlane(ctx, state, time);
  ctx.restore();
  drawTopHud(ctx, state);
  drawMinimap(ctx, state);
  drawMessageBanner(ctx, state);
  if (state.mode === 'title') drawTitleOverlay(ctx, false);
  if (shotScene === 'start') drawTitleOverlay(ctx, true);
  if (state.mode === 'paused') drawPausedOverlay(ctx);
  if (state.mode === 'crashed' || state.mode === 'landed') drawEndOverlay(ctx, state);
  drawInstrumentPanel(ctx, state);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (shotScene) {
    renderFrame(sceneTime);
    window.__emberwingReady = true;
    return; // deterministic still scene for screenshots
  }
  sceneTime += dt;
  if (state.mode === 'title') {
    // Slow cinematic drift behind the title so the isles are alive.
    state.yaw = Math.sin(sceneTime * 0.07) * 0.35;
    state.roll = Math.sin(sceneTime * 0.11) * 0.16;
    state.propAngle = (state.propAngle + dt * 30) % (Math.PI * 2);
    state.aglFt = Math.max(0, (state.y - terrainHeightAt(state.x, state.z)) * 3.28084);
  } else if (state.mode === 'flying') {
    reactToEvents(stepFlight(state, input.snapshot(), dt));
    if (state.stalled && sceneTime > stallBeepAt) {
      audio.playStallWarning();
      stallBeepAt = sceneTime + 0.9;
    }
  }
  audio.updateEngine(state.throttle, state.speedKt, state.mode === 'flying');
  renderFrame(sceneTime);
  window.__emberwingState = {
    mode: state.mode, speedKt: Math.round(state.speedKt), altFt: Math.round(state.y * 3.28084),
    ringIndex: state.ringIndex, score: state.score, fuel: Math.round(state.fuel),
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
