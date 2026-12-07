// The game's rules and state, with no drawing and no browser in it: a survey ship with
// inertia, six planets to scan, drifting asteroids, fuel pods, a derelict freighter and the
// home station that refuels and repairs. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
import { ASTEROIDS, DERELICT, FIELD, MISSION_SECONDS, PLANETS, PODS, SHIP, STATION } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_SCAN = 2;
export const EVENT_POD = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

export function createWorld(random) {
  const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, invulnerable: 0, thrusting: false };
  const planets = PLANETS.map((p) => ({ ...p, surveyed: false }));
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS; i += 1) {
    asteroids.push({ x: 0, y: 0, vx: 0, vy: 0, radius: 0, spin: 0, angle: 0 });
  }
  const pods = [];
  for (let i = 0; i < PODS; i += 1) {
    pods.push({ x: 0, y: 0, active: true, bob: 0 });
  }
  const derelict = { ...DERELICT, surveyed: false };
  const log = [];
  const state = {
    ship, planets, asteroids, pods, derelict, log,
    credits: 0, fuel: SHIP.fuelMax, hull: SHIP.hullMax,
    surveyed: 0, timeLeft: MISSION_SECONDS, elapsed: 0,
    scanTarget: null, scanProgress: 0, navTarget: null, over: false, won: false, message: '',
  };

  function addLog(text) {
    log.push({ t: Math.floor(state.elapsed), text });
    if (log.length > 5) log.shift();
  }

  function placeAsteroid(a) {
    // Keep the lanes near the station and the first planet clear at spawn.
    do {
      a.x = 240 + random() * (FIELD.width - 320);
      a.y = 80 + random() * (FIELD.height - 160);
    } while (dist(a.x, a.y, STATION.x, STATION.y) < 180 || dist(a.x, a.y, PLANETS[0].x, PLANETS[0].y) < 120);
    const angle = random() * Math.PI * 2;
    const speed = 12 + random() * 26;
    a.vx = Math.cos(angle) * speed;
    a.vy = Math.sin(angle) * speed;
    a.radius = 12 + random() * 16;
    a.spin = (random() - 0.5) * 1.2;
    a.angle = random() * Math.PI * 2;
  }

  function placePod(p) {
    p.x = 200 + random() * (FIELD.width - 400);
    p.y = 90 + random() * (FIELD.height - 180);
    p.bob = random() * Math.PI * 2;
    p.active = true;
  }

  function reset() {
    ship.x = STATION.x + 90;
    ship.y = STATION.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.invulnerable = 0;
    ship.thrusting = false;
    for (const p of planets) p.surveyed = false;
    for (const a of asteroids) placeAsteroid(a);
    for (const p of pods) placePod(p);
    derelict.surveyed = false;
    log.length = 0;
    state.credits = 0;
    state.fuel = SHIP.fuelMax;
    state.hull = SHIP.hullMax;
    state.surveyed = 0;
    state.timeLeft = MISSION_SECONDS;
    state.elapsed = 0;
    state.scanTarget = null;
    state.scanProgress = 0;
    state.over = false;
    state.won = false;
    state.message = '';
    addLog('Launched from Solara Station.');
  }

  function nearestScannable() {
    let best = null;
    let bestD = Infinity;
    const check = (body, kind) => {
      if (body.surveyed) return;
      const d = dist(ship.x, ship.y, body.x, body.y) - body.radius;
      if (d < SHIP.scanRange && d < bestD) { bestD = d; best = { body, kind }; }
    };
    for (const p of planets) check(p, 'planet');
    check(derelict, 'derelict');
    return best;
  }

  function finishScan(target) {
    const body = target.body;
    body.surveyed = true;
    state.credits += body.value;
    if (target.kind === 'planet') {
      state.surveyed += 1;
      addLog(`${body.name}: ${body.find} +${body.value}`);
    } else {
      addLog(`Derelict freighter +${body.value}`);
    }
    state.scanProgress = 0;
    state.scanTarget = null;
    if (state.surveyed === planets.length) {
      state.won = true;
      state.over = true;
      state.message = 'All six planets surveyed. The Aurelia system is mapped.';
      return EVENT_SCAN | EVENT_WIN;
    }
    return EVENT_SCAN;
  }

  /**
   * One fixed step. `input` is { tx, ty, scan, target }: a thrust vector, whether the
   * scan key is held, and a click-to-fly target in field coordinates (or null). With
   * `harmless` set (the title screen's backdrop) the ship drifts but nothing is scored,
   * damaged or ended.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    if (!harmless) state.timeLeft = Math.max(0, state.timeLeft - dt);

    let tx = input.tx;
    let ty = input.ty;
    if ((tx === 0 && ty === 0) && input.target) {
      const dx = input.target.x - ship.x;
      const dy = input.target.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) { tx = dx / d; ty = dy / d; }
      else input.target = null;
    }
    const thrusting = (tx !== 0 || ty !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      ship.vx += tx * SHIP.thrust * dt;
      ship.vy += ty * SHIP.thrust * dt;
      if (!harmless) state.fuel = Math.max(0, state.fuel - SHIP.fuelDrain * dt);
      const drag = Math.exp(-SHIP.drag * dt);
      ship.vx *= drag;
      ship.vy *= drag;
      clampSpeed(ship);
      ship.angle = Math.atan2(ship.vy, ship.vx);
    } else {
      const drag = Math.exp(-SHIP.drag * 0.4 * dt);
      ship.vx *= drag;
      ship.vy *= drag;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Bounce softly off the edge of the charted system.
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 20) { ship.x = FIELD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 70) { ship.y = 70; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 20) { ship.y = FIELD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Docking at the station refuels and repairs, and never while scanning.
    const docked = dist(ship.x, ship.y, STATION.x, STATION.y) < STATION.dockRange;
    if (docked) {
      state.fuel = Math.min(SHIP.fuelMax, state.fuel + SHIP.refuelRate * dt);
      state.hull = Math.min(SHIP.hullMax, state.hull + SHIP.repairRate * dt);
      state.scanProgress = 0;
      state.scanTarget = null;
    }

    // Scanning: hold the key near an unsurveyed body and the ring fills.
    const near = nearestScannable();
    if (!harmless && input.scan && near && !docked) {
      state.scanTarget = near;
      state.scanProgress += dt / SHIP.scanSeconds;
      if (state.scanProgress >= 1) events |= finishScan(near);
    } else {
      state.scanProgress = 0;
      state.scanTarget = null;
    }

    for (const a of asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      if (a.x < -40) a.x = FIELD.width + 40;
      if (a.x > FIELD.width + 40) a.x = -40;
      if (a.y < 30) a.y = FIELD.height + 40;
      if (a.y > FIELD.height + 40) a.y = 30;
      if (harmless || ship.invulnerable > 0) continue;
      if (dist(ship.x, ship.y, a.x, a.y) < SHIP.radius + a.radius - 4) {
        state.hull -= SHIP.hitDamage;
        ship.invulnerable = SHIP.invulnerable;
        // Knock the ship away from the rock.
        const dx = ship.x - a.x;
        const dy = ship.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        ship.vx += (dx / d) * 180;
        ship.vy += (dy / d) * 180;
        addLog(`Asteroid strike! Hull ${Math.max(0, Math.round(state.hull))}%.`);
        events |= EVENT_HIT;
        if (state.hull <= 0) {
          state.hull = 0;
          state.over = true;
          state.message = 'Hull breached. The survey ends here.';
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    for (const p of pods) {
      p.bob += dt * 2;
      if (!harmless && p.active && dist(ship.x, ship.y, p.x, p.y) < SHIP.radius + 14) {
        p.active = false;
        state.fuel = Math.min(SHIP.fuelMax, state.fuel + 30);
        addLog('Fuel canister +30.');
        events |= EVENT_POD;
      }
    }

    if (!harmless && state.fuel <= 0 && !docked) {
      state.over = true;
      state.message = 'Out of fuel, adrift between the stars.';
      events |= EVENT_OVER;
      return events;
    }
    if (!harmless && state.timeLeft <= 0) {
      state.over = true;
      state.message = state.surveyed === planets.length
        ? 'All six planets surveyed. The Aurelia system is mapped.'
        : `Survey window closed: ${state.surveyed} of 6 planets mapped.`;
      state.won = state.surveyed === planets.length;
      events |= EVENT_OVER;
      return events;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
