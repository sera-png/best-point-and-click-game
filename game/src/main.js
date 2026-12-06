// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and ending. Clicks land on a
// hotspot (Mira walks over and acts), on an inventory object (use it), or on the dialogue
// box (advance the line). The cursor names what answers back: a pointer over a hotspot
// or an inventory object, a hand over the dialogue box.
//
// ?seed=N fixes the dust and fireflies. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?test=1 exposes window.__game (world, input, renderer) for headless checks.
import { DIALOGUE, FIELD, INVENTORY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_ADVANCE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const testMode = params.get('test') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.hover, 1.6);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (px, py) => {
    const view = renderer.view;
    return { x: (px * (window.devicePixelRatio || 1) - view.x) / view.scale, y: (py * (window.devicePixelRatio || 1) - view.y) / view.scale };
  });
  let screen = SCREEN_TITLE;
  let hover = null;
  let time = 0;
  let last = performance.now();
  let accumulator = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function inBox(point, box) {
    return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
  }

  function inventorySlot(point) {
    const inv = INVENTORY;
    if (!inBox(point, inv)) return -1;
    for (let i = 0; i < 2; i += 1) {
      const sx = inv.x + 120 + i * (inv.slot + inv.gap);
      if (point.x >= sx && point.x <= sx + inv.slot && point.y >= inv.y + 8 && point.y <= inv.y + inv.slot - 8) return i;
    }
    return -1;
  }

  function handleClick(point) {
    if (screen === SCREEN_TITLE) {
      world.start();
      screen = SCREEN_PLAY;
      announce('Playing. Light the lantern, open the chest, wind the music box.');
      return;
    }
    if (screen === SCREEN_END) {
      world.reset();
      screen = SCREEN_TITLE;
      announce('Title. The Lantern Keeper’s Attic.');
      return;
    }
    const slot = inventorySlot(point);
    if (slot >= 0) {
      world.clickInventory(slot);
      announce(world.state.dialogue.text);
      return;
    }
    if (inBox(point, DIALOGUE)) {
      // Clicking the dialogue box advances nothing by itself — the line changes when
      // Mira does something — but it clears a selected object, like putting it away.
      if (world.state.selected) {
        world.state.selected = null;
        announce('The key goes back in the pocket.');
      }
      return;
    }
    const id = world.hoverAt(point.x, point.y);
    if (id) {
      world.clickHotspot(id);
      announce(`${id}. Mira walks over.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    accumulator += dt;
    const actions = input.takeActions();
    if (actions & ACTION_ADVANCE) {
      if (screen === SCREEN_TITLE) handleClick({ x: -1, y: -1 });
      else if (screen === SCREEN_END) handleClick({ x: -1, y: -1 });
    }
    if (actions & 2) world.state.selected = null;
    const click = input.takeClick();
    if (click) handleClick(click);
    const pointer = input.pointer();
    hover = pointer.inside && screen === SCREEN_PLAY ? world.hoverAt(pointer.x, pointer.y) : null;
    const overInventory = pointer.inside && screen === SCREEN_PLAY && inventorySlot(pointer) >= 0;
    const overDialogue = pointer.inside && screen === SCREEN_PLAY && inBox(pointer, DIALOGUE);
    canvas.style.cursor = hover || overInventory ? 'pointer' : overDialogue ? 'text' : 'default';
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
      if (world.state.screen === SCREEN_END && screen !== SCREEN_END) {
        screen = SCREEN_END;
        announce('The attic remembers. The game is complete.');
      }
    }
    renderer.draw(world.state, screen, hover, time);
  }

  if (testMode) {
    window.__game = { world, input, renderer, handleClick, inventorySlot, inBox };
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
