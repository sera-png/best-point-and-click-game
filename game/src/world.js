// The game's rules and story state, with no drawing and no browser in it: Mira, the three
// hotspots, the two inventory objects, the dialogue, and the little puzzle chain that ends
// the game. step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. Marmalade the cat
// remembers what Mira has already done, and answers differently for it.
import { FIELD, HOTSPOTS, MIRA, MOTES, FIREFLIES } from './config.js';

export const EVENT_LIGHT = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_TUNE = 4;
export const EVENT_END = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'ending';

const LETTER_TEXT = [
  '“My dear Mira — light the lantern, open the chest, wind the music box.',
  'Do all three before night falls, and the attic will remember you.” — Grandmother',
];

/** The cat's lines, chosen by what Mira has already done: he remembers. */
function catLine(state) {
  if (!state.flags.metCat) {
    return {
      speaker: 'Marmalade',
      text: 'Mrrp? Oh — it is you. The attic has been so quiet since your grandmother left. The lantern is cold, child.',
    };
  }
  if (state.flags.boxWound) {
    return { speaker: 'Marmalade', text: 'That tune! She used to hum it while she wound the box. You sound just like her, Mira.' };
  }
  if (state.flags.chestOpen && state.flags.lanternLit) {
    return { speaker: 'Marmalade', text: 'The lantern burns and the chest stands open. Only the music box is left, Mira. Wind it — I shall listen.' };
  }
  if (state.flags.chestOpen) {
    return { speaker: 'Marmalade', text: 'You opened it! The music box sleeps in there still. But the room is dark — light the lantern first, or the tune will have nowhere to go.' };
  }
  if (state.flags.lanternLit) {
    return { speaker: 'Marmalade', text: 'Warm light again. She lit it every dusk, you know — and the chest, child, the chest holds her music box. The key is in your pocket.' };
  }
  if (state.flags.letterRead) {
    return { speaker: 'Marmalade', text: 'You read her letter, then. Good. Begin with the lantern — it hangs above you, cold as the evening.' };
  }
  return { speaker: 'Marmalade', text: 'Still here, still waiting. Talk to me again when you have done something worth remembering.' };
}

function hotspotAt(x, y, chestOpen) {
  // The music box sits on the open chest and overlaps its top edge: it wins the
  // hit test while the chest stands open, or the chest would swallow its clicks.
  if (chestOpen
    && x >= HOTSPOTS.musicBox.x && x <= HOTSPOTS.musicBox.x + HOTSPOTS.musicBox.w
    && y >= HOTSPOTS.musicBox.y && y <= HOTSPOTS.musicBox.y + HOTSPOTS.musicBox.h) return 'musicBox';
  for (const id of ['lantern', 'chest', 'cat']) {
    const h = HOTSPOTS[id];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return id;
  }
  return null;
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    mira: { x: MIRA.x, target: MIRA.x, walking: false },
    flags: { letterRead: false, lanternLit: false, chestOpen: false, boxWound: false, metCat: false, catTalks: 0 },
    inventory: [
      { id: 'key', name: 'Brass Key', used: false },
      { id: 'letter', name: 'Folded Letter', used: false },
    ],
    selected: null,
    dialogue: { speaker: 'Mira', text: 'Grandmother’s attic… I have not been up here since I was small. Everything is exactly as she left it.' },
    warmth: 0.3,
    notes: [],
    motes: [],
    fireflies: [],
    endTimer: 0,
    message: '',
  };
  for (let i = 0; i < MOTES; i += 1) {
    state.motes.push({ x: random() * FIELD.width, y: 60 + random() * 420, r: 1 + random() * 2, drift: 4 + random() * 10, phase: random() * 6.28 });
  }
  for (let i = 0; i < FIREFLIES; i += 1) {
    state.fireflies.push({ x: random() * FIELD.width, y: 80 + random() * 400, r: 2 + random() * 2, phase: random() * 6.28, speed: 12 + random() * 20 });
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.mira.x = MIRA.x;
    state.mira.target = MIRA.x;
    state.mira.walking = false;
    state.flags = { letterRead: false, lanternLit: false, chestOpen: false, boxWound: false, metCat: false, catTalks: 0 };
    state.inventory = [
      { id: 'key', name: 'Brass Key', used: false },
      { id: 'letter', name: 'Folded Letter', used: false },
    ];
    state.selected = null;
    state.dialogue = { speaker: 'Mira', text: 'Grandmother’s attic… I have not been up here since I was small. Everything is exactly as she left it.' };
    state.warmth = 0.3;
    state.notes = [];
    state.endTimer = 0;
    state.message = '';
  }

  function say(speaker, text) {
    state.dialogue = { speaker, text };
  }

  function start() {
    state.screen = SCREEN_PLAY;
    say('Mira', 'Three things before night falls — the lantern, the chest, the music box. Grandmother’s letter will tell me how.');
  }

  /** Click an inventory slot (0 = key, 1 = letter). The letter reads; the key selects. */
  function clickInventory(index) {
    const item = state.inventory[index];
    if (!item) return 0;
    if (item.id === 'letter') {
      state.flags.letterRead = true;
      state.selected = null;
      say('Grandmother’s letter', LETTER_TEXT.join(' '));
      return 0;
    }
    state.selected = state.selected === 'key' ? null : 'key';
    say('Mira', state.selected === 'key'
      ? 'The brass key — small, warm from my pocket, its teeth shaped like a tiny lantern.'
      : 'The key goes back in my pocket. Best keep my hands free.');
    return 0;
  }

  function useKeyOnChest() {
    state.flags.chestOpen = true;
    state.inventory[0].used = true;
    state.selected = null;
    say('Mira', 'The key turns — and the chest sighs open. Inside, wrapped in faded velvet, sleeps Grandmother’s music box.');
    return EVENT_UNLOCK;
  }

  /** Click a hotspot by id. Mira walks to it first; the effect lands when she arrives. */
  function clickHotspot(id) {
    if (state.screen !== SCREEN_PLAY) return 0;
    if (id === 'musicBox' && !state.flags.chestOpen) return 0;
    const h = HOTSPOTS[id];
    // Mira stands beside the thing she is using, not in front of it: to the left of
    // the chest and the music box on it, to the right of the cat, under the lantern.
    const target = id === 'cat' ? 400 : id === 'chest' || id === 'musicBox' ? h.x - 70 : h.x + h.w / 2;
    state.mira.target = Math.max(80, Math.min(FIELD.width - 80, target));
    state.mira.walking = true;
    state.mira.pending = id;
    return 0;
  }

  /** The arrival: what actually happens when Mira reaches the hotspot she was sent to. */
  function arrive(id) {
    if (id === 'lantern') {
      if (!state.flags.lanternLit) {
        state.flags.lanternLit = true;
        say('Mira', 'A match, a breath — and the lantern catches. Warm light spills across the attic, and the dust dances in it like gold.');
        return EVENT_LIGHT;
      }
      say('Mira', 'The lantern burns steady and warm. Grandmother would be glad to see it lit again.');
      return 0;
    }
    if (id === 'chest') {
      if (!state.flags.chestOpen) {
        if (state.selected === 'key') return useKeyOnChest();
        say('Mira', 'Locked tight. The keyhole is shaped like a tiny lantern — and the brass key in my pocket has exactly that shape.');
        return 0;
      }
      say('Mira', 'The chest stands open, its velvet empty now that the music box is out. It smells of cedar and old summers.');
      return 0;
    }
    if (id === 'musicBox') {
      if (!state.flags.boxWound) {
        state.flags.boxWound = true;
        for (let i = 0; i < 8; i += 1) {
          state.notes.push({ x: 1060 + (i % 4) * 14, y: 360 - i * 8, life: 2.4, drift: 12 + i * 3 });
        }
        if (state.flags.lanternLit) {
          say('Marmalade', 'That tune… that is her tune. Listen, Mira — the attic is remembering.');
          state.endTimer = 2.2;
          return EVENT_TUNE;
        }
        say('Mira', 'The music box plays its lullaby — sweet, but the room is still dark. The lantern first, I think; the tune deserves light.');
        return EVENT_TUNE;
      }
      say('Mira', 'The music box turns its little brass key, patient as ever. Some tunes never wear out.');
      return 0;
    }
    if (id === 'cat') {
      state.flags.metCat = true;
      state.flags.catTalks += 1;
      say(catLine(state).speaker, catLine(state).text);
      return 0;
    }
    return 0;
  }

  function step(dt) {
    const targetWarmth = state.flags.lanternLit ? 1 : 0.3;
    state.warmth += (targetWarmth - state.warmth) * Math.min(1, dt * 1.6);
    if (state.mira.walking) {
      const dx = state.mira.target - state.mira.x;
      const stepSize = MIRA.speed * dt;
      if (Math.abs(dx) <= stepSize) {
        state.mira.x = state.mira.target;
        state.mira.walking = false;
        const pending = state.mira.pending;
        state.mira.pending = null;
        if (pending) {
          const events = arrive(pending);
          if (events & EVENT_TUNE && state.flags.lanternLit && state.flags.boxWound) {
            // The ending waits for the tune to breathe before the screen changes.
          }
          state.lastEvents = events;
        }
      } else {
        state.mira.x += Math.sign(dx) * stepSize;
      }
    }
    for (const mote of state.motes) {
      mote.phase += dt;
      mote.y -= mote.drift * dt * 0.2;
      mote.x += Math.sin(mote.phase) * 6 * dt;
      if (mote.y < 40) { mote.y = 480; mote.x = random() * FIELD.width; }
    }
    for (const note of state.notes) {
      note.life -= dt;
      note.y -= note.drift * dt;
    }
    state.notes = state.notes.filter((note) => note.life > 0);
    if (state.endTimer > 0) {
      state.endTimer -= dt;
      if (state.endTimer <= 0) {
        state.screen = SCREEN_END;
        return EVENT_END;
      }
    }
    for (const fly of state.fireflies) {
      fly.phase += dt;
      fly.x += Math.cos(fly.phase * 0.7) * fly.speed * dt;
      fly.y += Math.sin(fly.phase) * 10 * dt;
    }
    const events = state.lastEvents || 0;
    state.lastEvents = 0;
    return events;
  }

  reset();
  return {
    state, reset, start, step,
    clickHotspot, clickInventory,
    hotspotAt,
    /** The hotspot under a playfield point, or null; the music box hides until the chest opens. */
    hoverAt(x, y) {
      const id = hotspotAt(x, y, state.flags.chestOpen);
      if (id === 'musicBox' && !state.flags.chestOpen) return null;
      return id;
    },
  };
}
