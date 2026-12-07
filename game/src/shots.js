// The screenshot scenes behind ?shot=start|play|survey|end. Each one sets up a real
// world state — a fresh launch, a scan in progress, a half-mapped system, a finished
// survey — and then steps the real rules forward, so the frame is what a short game
// really looks like and the same seed always gives the same frame. The autopilot flies
// with a braking controller (aim for a speed that shrinks as the target nears), so it
// settles beside a planet instead of overshooting it and burning all its fuel.
import { SHIP, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;

/** Thrust toward (x, y) at a speed that shrinks with the distance, braking to a stop. */
function steerTo(state, x, y) {
  const dx = x - state.ship.x;
  const dy = y - state.ship.y;
  const d = Math.hypot(dx, dy);
  if (d <= 12) return { tx: 0, ty: 0 };
  const want = Math.min(220, d * 1.5);
  const dvx = (dx / d) * want - state.ship.vx;
  const dvy = (dy / d) * want - state.ship.vy;
  const m = Math.hypot(dvx, dvy);
  if (m <= 1) return { tx: dvx, ty: dvy };
  return { tx: dvx / m, ty: dvy / m };
}

function flyTo(world, x, y, seconds) {
  const state = world.state;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const t = steerTo(state, x, y);
    world.step(STEP, { tx: t.tx, ty: t.ty, scan: false, target: null }, true);
    if (state.over) break;
  }
}

function scanPlanet(world, index) {
  const state = world.state;
  const planet = state.planets[index];
  const holdX = planet.x;
  const holdY = planet.y - planet.radius - 40;
  flyTo(world, holdX, holdY, 10);
  for (let i = 0; i < (SHIP.scanSeconds + 1) / STEP; i += 1) {
    const t = steerTo(state, holdX, holdY);
    world.step(STEP, { tx: t.tx, ty: t.ty, scan: true, target: null }, false);
    if (planet.surveyed || state.over) break;
  }
}

/**
 * Set `world` to the named scene (start, play, survey or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'play') {
    scanPlanet(world, 0);
    // Drift on toward Brine with the first find in the log.
    flyTo(world, 460, 140, 5);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'survey') {
    scanPlanet(world, 0);
    scanPlanet(world, 1);
    scanPlanet(world, 2);
    // Mid-scan of Thistledown, three finds logged.
    const planet = state.planets[3];
    const holdX = planet.x;
    const holdY = planet.y - planet.radius - 40;
    flyTo(world, holdX, holdY, 8);
    for (let i = 0; i < (SHIP.scanSeconds * 0.55) / STEP; i += 1) {
      const t = steerTo(state, holdX, holdY);
      world.step(STEP, { tx: t.tx, ty: t.ty, scan: true, target: null }, false);
    }
    return { screen: SCREEN_PLAY, best: state.credits };
  }
  if (name === 'end') {
    for (let i = 0; i < state.planets.length; i += 1) scanPlanet(world, i);
    return { screen: SCREEN_OVER, best: state.credits };
  }
  // start: a fresh launch, the ship drifting out from the station.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    world.step(STEP, { tx: 0.6, ty: -0.3, scan: false, target: null }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
