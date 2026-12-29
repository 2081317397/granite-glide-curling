// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The sheet runs vertically down the middle of the canvas: the hack (where
// stones are thrown from) sits near the bottom, the house near the top.
export const SHEET = {
  left: 410,
  right: 870,
  top: 92,
  bottom: 712,
  centerX: 640,
  // Tee (house centre), hog line and hack, in canvas pixels.
  teeY: 300,
  hogY: 580,
  hackY: 672,
};

// House rings, in pixels (sheet is ~14.5 ft wide, so 1 ft is ~31 px).
export const HOUSE = {
  outer: 186, // 12 ft ring
  mid: 124, // 8 ft ring
  inner: 62, // 4 ft ring
  button: 16, // 1 ft button
};

export const STONE = { radius: 15, mass: 1 };

export const PHYSICS = {
  // Base sliding friction, px/s^2. A draw thrown at drawSpeed stops at the
  // button; sweeping cuts friction and curl while it lasts.
  friction: 300,
  sweepFriction: 218,
  // Lateral curl acceleration, px/s^2, at full slide speed, in the stone's
  // turn direction (+1 curls right, -1 curls left).
  curl: 26,
  sweepCurl: 11,
  // A stone slower than this is at rest.
  restSpeed: 6,
  // Stones that cross the back line or a side line are out of play.
  // The back line sits one house-radius behind the tee.
  backY: 114,
  // Collision restitution between two stones.
  restitution: 0.92,
};

// Throw speeds, px/s, at the moment of release. The hack sits 372 px below
// the button, and friction stops a stone after v^2 / (2 * friction) px, so
// a draw at 470 stops on the button and a swept one runs long.
export const THROW = {
  draw: 470, // lands on the button from the hack
  guard: 330, // stops just in front of the house
  takeout: 800, // blasts a stone out of the house
  peel: 950, // maximum weight
};

export const MATCH = {
  ends: 6,
  stonesPerTeamPerEnd: 8,
};

export const TEAMS = {
  red: { name: 'Embers', colour: '#d8402f', dark: '#8f1f14', handle: '#ff6b57' },
  yellow: { name: 'Gold', colour: '#e8b400', dark: '#8a6d00', handle: '#ffd94d' },
};

export const PALETTE = {
  backdrop: '#0d1b2a',
  panel: '#12283d',
  panelEdge: '#24425e',
  ice: '#cfe8f2',
  iceShadow: '#a8cfe0',
  iceLine: '#2b6cb0',
  iceRed: '#c0392b',
  iceBlue: '#2471a3',
  text: '#eef4f8',
  muted: '#9db8c8',
  gold: '#ffd94d',
  brush: '#f5f0dc',
  guide: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
