// Pointer and keyboard input for a point and click game. The pointer's position is tracked
// every move so the game can name the hotspot under it and change the cursor; clicks are
// queued as one-shot events and taken once by the loop, so a click between two frames is
// never lost and never counted twice. Keyboard: Space or Enter advances the dialogue,
// Escape clears the selected inventory object.
export const ACTION_ADVANCE = 1;

export function createInput(canvas, toField) {
  let pointer = { x: -1, y: -1, inside: false };
  let click = null;
  let actions = 0;

  function fieldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return toField(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = fieldPoint(event);
    pointer = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = fieldPoint(event);
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_ADVANCE;
      event.preventDefault();
    } else if (event.code === 'Escape') {
      actions |= 2;
    }
  });

  return {
    /** The pointer's playfield position, or an off-field point when it is away. */
    pointer() {
      return pointer;
    },
    /** The playfield point of the click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
