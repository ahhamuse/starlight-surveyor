// Every tuning number, colour and place in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the screen
// size. The Aurelia system: one home station and six planets worth reaching, each with its
// own find, its own colour and its own survey value.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of mission time before the survey window closes. */
export const MISSION_SECONDS = 240;

export const SHIP = {
  radius: 13,
  thrust: 460,
  drag: 0.55,
  maxSpeed: 330,
  fuelMax: 100,
  fuelDrain: 3,
  hullMax: 100,
  hitDamage: 18,
  invulnerable: 1.5,
  scanSeconds: 1.6,
  scanRange: 78,
  refuelRate: 22,
  repairRate: 10,
};

export const STATION = { x: 140, y: 360, radius: 46, dockRange: 96, name: 'Solara Station' };

export const PLANETS = [
  { name: 'Aurelia', x: 330, y: 170, radius: 38, color: '#e8a34c', ring: '#c47f2e', find: 'helium-3 vents', value: 120 },
  { name: 'Brine', x: 540, y: 110, radius: 30, color: '#4fc3c7', ring: null, find: 'subsurface ocean', value: 100 },
  { name: 'Kestrel Rock', x: 720, y: 215, radius: 26, color: '#9aa3ad', ring: null, find: 'iridium lodes', value: 90 },
  { name: 'Thistledown', x: 900, y: 150, radius: 34, color: '#7ec850', ring: '#5a9e38', find: 'spore forests', value: 140 },
  { name: 'Ember', x: 960, y: 470, radius: 30, color: '#e5534b', ring: null, find: 'magma crystals', value: 110 },
  { name: 'Glaciem', x: 600, y: 520, radius: 32, color: '#cfe8f5', ring: null, find: 'water ice', value: 80 },
];

export const DERELICT = { x: 400, y: 480, radius: 16, find: 'a derelict freighter', value: 60 };

export const ASTEROIDS = 10;
export const PODS = 5;

export const PALETTE = {
  backdrop: '#05070f',
  sky: '#0a0e22',
  ship: '#7fd4ff',
  flame: '#ffb347',
  asteroid: '#8b8578',
  pod: '#f2c94c',
  derelict: '#b9c4d6',
  panel: '#131a2e',
  panelEdge: '#2c3a5e',
  text: '#eef1f5',
  muted: '#9aa7bd',
  gold: '#f2c94c',
  green: '#7ec850',
  red: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-surveyor.best';
