// The screenshot scenes behind ?shot=start|play|cat|end. Each one plays the real rules
// forward from a fresh world — Mira walks, lights, unlocks and winds for real — so the
// frame is what a short game really looks like and the same seed always gives the same
// frame. The returned hover names the hotspot whose label the frame shows.
import { STEP } from './config.js';
import { SCREEN_END, SCREEN_PLAY } from './world.js';

/** Step the world until Mira stops walking (or a generous cap, so a stuck walk ends). */
function runToArrival(world) {
  for (let index = 0; index < 900; index += 1) {
    world.step(STEP);
    if (!world.state.mira.walking) return;
  }
}

function settle(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play, cat or end; any other name is start) and
 * return the screen to draw over it and the hotspot to label.
 */
export function stageShot(name, world) {
  world.reset();
  world.start();
  if (name === 'play') {
    world.clickHotspot('lantern');
    runToArrival(world);
    world.clickInventory(0);
    world.clickHotspot('chest');
    runToArrival(world);
    settle(world, 1);
    return { screen: SCREEN_PLAY, hover: 'musicBox' };
  }
  if (name === 'cat') {
    world.clickHotspot('lantern');
    runToArrival(world);
    world.clickHotspot('cat');
    runToArrival(world);
    settle(world, 0.5);
    return { screen: SCREEN_PLAY, hover: 'cat' };
  }
  if (name === 'end') {
    world.clickHotspot('lantern');
    runToArrival(world);
    world.clickInventory(0);
    world.clickHotspot('chest');
    runToArrival(world);
    world.clickHotspot('musicBox');
    runToArrival(world);
    settle(world, 3);
    return { screen: SCREEN_END, hover: null };
  }
  return { screen: SCREEN_PLAY, hover: 'lantern' };
}
