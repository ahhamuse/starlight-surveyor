// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. A starfield, nebulae, ringed planets, the home station, drifting asteroids and a
// little survey ship; the HUD carries credits, fuel, hull, the mission clock, how many
// planets are surveyed and the survey log, so a single frame shows the whole game.
import { FIELD, FONT, PALETTE, SHIP, STATION } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 132, line: 32, bottom: 72 };
const LOG_X = 1000;
const LOG_W = 256;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const creditsLabel = cachedLabel('Credits ');
  const surveyedLabel = cachedLabel('Surveyed ');
  const finalLabel = cachedLabel('Credits ');
  const bestLabel = cachedLabel('Best ');

  // A fixed starfield, seeded by hand so every frame and every screenshot agrees.
  const stars = [];
  let s = 1234567;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 150; i += 1) {
    stars.push({ x: rnd() * FIELD.width, y: 64 + rnd() * (FIELD.height - 64), r: 0.6 + rnd() * 1.5, a: 0.35 + rnd() * 0.65 });
  }
  const nebulae = [
    { x: 260, y: 220, r: 190, color: 'rgba(90, 60, 160, 0.20)' },
    { x: 980, y: 420, r: 220, color: 'rgba(30, 110, 130, 0.18)' },
    { x: 640, y: 640, r: 170, color: 'rgba(160, 70, 90, 0.14)' },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function bar(x, y, w, h, frac, color, bg) {
    context.fillStyle = bg;
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  }

  function drawField(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of nebulae) {
      const g = context.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = g;
      context.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const star of stars) {
      context.globalAlpha = star.a;
      circle(star.x, star.y, star.r, '#ffffff');
    }
    context.globalAlpha = 1;

    // Home station: a ringed dock with a beacon.
    context.strokeStyle = '#8fb8d8';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    context.stroke();
    circle(STATION.x, STATION.y, 16, '#3a5a7a');
    circle(STATION.x, STATION.y, 5, PALETTE.gold);
    context.textBaseline = 'alphabetic';
    text(STATION.name, STATION.x, STATION.y + STATION.radius + 22, 15, PALETTE.muted, 'center');
    context.setLineDash([4, 6]);
    context.strokeStyle = 'rgba(143, 184, 216, 0.5)';
    context.lineWidth = 1;
    context.beginPath();
    context.arc(STATION.x, STATION.y, 96, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    // Planets, with a ring where the world says so and a tick once surveyed.
    for (const p of state.planets) {
      if (p.ring) {
        context.strokeStyle = p.ring;
        context.lineWidth = 4;
        context.beginPath();
        context.ellipse(p.x, p.y, p.radius + 12, (p.radius + 12) * 0.32, -0.35, 0, Math.PI * 2);
        context.stroke();
      }
      circle(p.x, p.y, p.radius, p.color);
      context.fillStyle = 'rgba(0,0,0,0.22)';
      context.beginPath();
      context.arc(p.x, p.y, p.radius, Math.PI * 0.25, Math.PI * 0.9);
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.35)';
      context.lineWidth = 1;
      context.beginPath();
      context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      context.stroke();
      text(p.name, p.x, p.y - p.radius - 10, 16, PALETTE.text, 'center');
      if (p.surveyed) {
        text('✓ surveyed', p.x, p.y + p.radius + 20, 13, PALETTE.green, 'center');
      } else {
        text(`${p.value} cr`, p.x, p.y + p.radius + 20, 13, PALETTE.gold, 'center');
      }
    }

    // The derelict freighter, a grey hull with a blinking light.
    const d = state.derelict;
    context.save();
    context.translate(d.x, d.y);
    context.rotate(0.6);
    context.fillStyle = PALETTE.derelict;
    context.fillRect(-14, -5, 28, 10);
    context.fillStyle = '#7a8698';
    context.fillRect(2, -9, 10, 5);
    context.restore();
    circle(d.x + 10, d.y - 8, 2.5, d.surveyed ? PALETTE.green : PALETTE.red);
    text(d.surveyed ? 'derelict ✓' : 'derelict', d.x, d.y + 30, 13, PALETTE.muted, 'center');

    // Fuel pods: gold canisters bobbing in place.
    for (const pod of state.pods) {
      if (!pod.active) continue;
      const bob = Math.sin(pod.bob) * 3;
      context.fillStyle = PALETTE.pod;
      context.fillRect(pod.x - 6, pod.y - 9 + bob, 12, 18);
      context.fillStyle = '#7a5c00';
      context.fillRect(pod.x - 6, pod.y - 3 + bob, 12, 3);
    }

    // Asteroids: grey spinning polygons.
    for (const a of state.asteroids) {
      context.save();
      context.translate(a.x, a.y);
      context.rotate(a.angle);
      context.fillStyle = PALETTE.asteroid;
      context.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const ang = (i / 7) * Math.PI * 2;
        const rr = a.radius * (0.75 + ((i * 37) % 10) / 40);
        if (i === 0) context.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else context.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      context.closePath();
      context.fill();
      context.restore();
    }

    // The ship: a little dart, flame when thrusting, blinking while invulnerable.
    const ship = state.ship;
    if (ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1) {
      context.save();
      context.translate(ship.x, ship.y);
      context.rotate(ship.angle);
      if (ship.thrusting) {
        context.fillStyle = PALETTE.flame;
        context.beginPath();
        context.moveTo(-SHIP.radius, 5);
        context.lineTo(-SHIP.radius - 14 - Math.random() * 6, 0);
        context.lineTo(-SHIP.radius, -5);
        context.closePath();
        context.fill();
      }
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(SHIP.radius + 4, 0);
      context.lineTo(-SHIP.radius, 9);
      context.lineTo(-SHIP.radius + 5, 0);
      context.lineTo(-SHIP.radius, -9);
      context.closePath();
      context.fill();
      context.fillStyle = '#0a0e22';
      circle(2, 0, 3.5, '#0a0e22');
      context.restore();
    }

    // Click-to-fly target marker.
    if (state.navTarget) {
      context.strokeStyle = 'rgba(127, 212, 255, 0.8)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(state.navTarget.x, state.navTarget.y, 10, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(state.navTarget.x - 16, state.navTarget.y);
      context.lineTo(state.navTarget.x + 16, state.navTarget.y);
      context.moveTo(state.navTarget.x, state.navTarget.y - 16);
      context.lineTo(state.navTarget.x, state.navTarget.y + 16);
      context.stroke();
    }

    // Scan progress ring around the body being scanned.
    if (state.scanTarget) {
      const b = state.scanTarget.body;
      context.strokeStyle = 'rgba(242, 201, 76, 0.35)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(b.x, b.y, b.radius + 12, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(b.x, b.y, b.radius + 12, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
      context.stroke();
      text('SCANNING…', b.x, b.y - b.radius - 44, 14, PALETTE.gold, 'center');
    }
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(5, 7, 15, 0.82)';
    context.fillRect(0, 0, FIELD.width, 56);
    context.textBaseline = 'top';
    text(creditsLabel(state.credits) + ' cr', 20, 16, 24, PALETTE.gold, 'left');
    text(surveyedLabel(state.surveyed) + ' / 6', 250, 16, 24, PALETTE.text, 'left');
    const mins = Math.floor(state.timeLeft / 60);
    const secs = Math.floor(state.timeLeft % 60);
    text(`Time ${mins}:${secs < 10 ? '0' : ''}${secs}`, 430, 16, 24, state.timeLeft < 30 ? PALETTE.red : PALETTE.text, 'left');
    text('Fuel', 620, 20, 18, PALETTE.muted, 'left');
    bar(670, 20, 130, 16, state.fuel / SHIP.fuelMax, state.fuel < 25 ? PALETTE.red : PALETTE.gold, '#2a3040');
    text('Hull', 830, 20, 18, PALETTE.muted, 'left');
    bar(880, 20, 130, 16, state.hull / SHIP.hullMax, state.hull < 30 ? PALETTE.red : PALETTE.green, '#2a3040');
    text('Dock at Solara Station to refuel', 1040, 20, 15, PALETTE.muted, 'left');

    // Survey log, bottom right.
    context.fillStyle = 'rgba(19, 26, 46, 0.88)';
    context.fillRect(LOG_X, FIELD.height - 24 - state.log.length * 24 - 34, LOG_W, state.log.length * 24 + 34);
    context.textBaseline = 'alphabetic';
    text('SURVEY LOG', LOG_X + 12, FIELD.height - 24 - state.log.length * 24 - 8, 14, PALETTE.gold, 'left');
    for (let i = 0; i < state.log.length; i += 1) {
      const entry = state.log[i];
      const mins2 = Math.floor(entry.t / 60);
      const secs2 = entry.t % 60;
      text(`${mins2}:${secs2 < 10 ? '0' : ''}${secs2}  ${entry.text}`, LOG_X + 12, FIELD.height - 24 - (state.log.length - 1 - i) * 24, 13, PALETTE.muted, 'left');
    }
    text('WASD / arrows thrust · click to set a course · hold E near a planet to scan · P pauses', 20, FIELD.height - 24, 14, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(19, 26, 46, 0.95)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'Six planets orbit the star Aurelia. Fly out, hold E to scan each one,',
    'log what you find, and mind your fuel and hull: asteroids bite, and',
    'only Solara Station refuels you. Survey all six before the clock runs out.',
    '',
  ];
  const PAUSED_LINES = ['The stars will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[3] = bestLabel(best);
      drawPanel('Starlight Surveyor', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.message;
      OVER_LINES[1] = `${finalLabel(state.credits)} · ${state.surveyed} of 6 planets surveyed`;
      OVER_LINES[2] = bestLabel(best);
      drawPanel(state.won ? 'Survey complete!' : 'Mission over', OVER_LINES, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
