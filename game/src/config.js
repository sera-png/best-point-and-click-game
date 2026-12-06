// Every tuning number, colour and piece of text in one place. The playfield is a fixed
// 1280x800 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Layout: the painted attic fills the top, the dialogue box sits
// above the inventory strip at the bottom.

export const FIELD = { width: 1280, height: 800, floorY: 560 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Hotspot rectangles in playfield coordinates: lantern, chest, cat. */
export const HOTSPOTS = {
  lantern: { x: 560, y: 96, w: 160, h: 190, label: 'Brass Lantern' },
  chest: { x: 950, y: 400, w: 230, h: 160, label: 'Old Chest' },
  musicBox: { x: 990, y: 380, w: 150, h: 90, label: 'Music Box' },
  cat: { x: 180, y: 330, w: 200, h: 130, label: 'Marmalade the Cat' },
};

/** Mira, the lantern keeper, stands here; she walks to the hotspot she is asked about. */
export const MIRA = { x: 620, y: 560, speed: 260 };

/** The dialogue box and the inventory strip. */
export const DIALOGUE = { x: 60, y: 600, w: 1160, h: 96 };
export const INVENTORY = { x: 60, y: 712, w: 1160, h: 72, slot: 76, gap: 16 };

export const PALETTE = {
  backdrop: '#17100a',
  wall: '#3a2417',
  wallDark: '#2c1a10',
  floor: '#4a2f1c',
  floorDark: '#3a2415',
  beam: '#241408',
  rug: '#7a2e2e',
  rugTrim: '#c9a227',
  windowGlow: '#e8b96a',
  dusk: '#8a5a7a',
  lanternGlow: '#ffc95e',
  flame: '#ffdf8a',
  text: '#f5e9d0',
  muted: '#c9b18a',
  panel: '#241608',
  panelEdge: '#6b4a26',
  hotspot: '#ffd97a',
  miraCloak: '#5a6e8a',
  miraSkin: '#e8b98a',
  miraHair: '#3a2415',
  cat: '#d98a3a',
  chest: '#6b4423',
  chestTrim: '#c9a227',
  paper: '#efe3c2',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Dust motes drifting in the light, and fireflies for the ending. */
export const MOTES = 26;
export const FIREFLIES = 18;
