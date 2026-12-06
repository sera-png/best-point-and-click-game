// Drawing only: the world's state and the current screen in, pixels out. The 1280x800
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is canvas-drawn: the attic, Mira, the cat, the hotspots, the dialogue
// box and the inventory strip. Text that holds a number is rebuilt only when it changes,
// so a frame allocates nothing.
import { DIALOGUE, FIELD, FONT, FONT_UI, HOTSPOTS, INVENTORY, PALETTE } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const LABEL = { w: 190, h: 30 };

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (context.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  function font(size, family) {
    const key = `${size}|${family}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${family}`);
    return fonts.get(key);
  }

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

  function text(value, x, y, size, color, align, family) {
    context.font = font(size, family || FONT);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  /** The attic itself: sloped roof, beams, round window, floor, rug and shelves. */
  function drawRoom(state, time) {
    const warm = state.warmth;
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.floorY);
    // Roof slope and beams.
    context.fillStyle = PALETTE.wallDark;
    context.beginPath();
    context.moveTo(0, 0); context.lineTo(300, 0); context.lineTo(0, 190); context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(FIELD.width, 0); context.lineTo(FIELD.width - 300, 0); context.lineTo(FIELD.width, 190); context.closePath();
    context.fill();
    context.fillStyle = PALETTE.beam;
    context.fillRect(0, 178, FIELD.width, 16);
    context.fillRect(420, 0, 18, 194);
    context.fillRect(842, 0, 18, 194);
    // Round window with a dusk sky, glowing warmer once the lantern is lit.
    const wx = 290; const wy = 300; const wr = 105;
    const sky = context.createRadialGradient(wx, wy, 10, wx, wy, wr);
    sky.addColorStop(0, warm > 0.6 ? '#f2c078' : PALETTE.windowGlow);
    sky.addColorStop(1, PALETTE.dusk);
    context.fillStyle = sky;
    context.beginPath(); context.arc(wx, wy, wr, 0, Math.PI * 2); context.fill();
    context.strokeStyle = PALETTE.beam; context.lineWidth = 12;
    context.beginPath(); context.arc(wx, wy, wr, 0, Math.PI * 2); context.stroke();
    context.lineWidth = 6;
    context.beginPath(); context.moveTo(wx - wr, wy); context.lineTo(wx + wr, wy); context.stroke();
    context.beginPath(); context.moveTo(wx, wy - wr); context.lineTo(wx, wy + wr); context.stroke();
    // Moon and stars in the window.
    context.fillStyle = '#f5e9d0';
    context.beginPath(); context.arc(wx + 42, wy - 44, 16, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#e8d9b0';
    context.beginPath(); context.arc(wx - 38, wy - 52, 2, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(wx - 12, wy + 34, 2, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(wx + 58, wy + 18, 2, 0, Math.PI * 2); context.fill();
    // Floor and rug.
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
    context.fillStyle = PALETTE.floorDark;
    for (let x = 0; x < FIELD.width; x += 90) context.fillRect(x, FIELD.floorY + 46, 90, 3);
    context.fillStyle = PALETTE.rug;
    roundRect(430, 592, 420, 96, 10); context.fill();
    context.strokeStyle = PALETTE.rugTrim; context.lineWidth = 4;
    roundRect(446, 604, 388, 72, 8); context.stroke();
    // Shelves with jars and books, left wall.
    context.fillStyle = PALETTE.beam;
    context.fillRect(60, 210, 180, 10);
    context.fillRect(60, 300, 180, 10);
    context.fillStyle = '#7a5a3a';
    context.fillRect(76, 176, 26, 34); context.fillRect(116, 182, 26, 28); context.fillRect(156, 170, 30, 40);
    context.fillStyle = '#4a6e8a'; context.fillRect(196, 178, 22, 32);
    context.fillStyle = '#8a4a5a'; context.fillRect(84, 268, 20, 32); context.fillRect(112, 272, 20, 28);
    context.fillStyle = '#c9a227'; context.fillRect(150, 264, 34, 36);
    // Dust motes drifting in the light.
    context.fillStyle = `rgba(255, 220, 150, ${0.25 + warm * 0.45})`;
    for (const mote of state.motes) {
      context.beginPath(); context.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2); context.fill();
    }
    // Warm light wash once the lantern burns.
    if (warm > 0.32) {
      const glow = context.createRadialGradient(640, 200, 40, 640, 260, 620);
      glow.addColorStop(0, `rgba(255, 201, 94, ${(warm - 0.3) * 0.28})`);
      glow.addColorStop(1, 'rgba(255, 201, 94, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, FIELD.width, FIELD.floorY);
    }
    void time;
  }

  /** The hanging brass lantern, lit or cold, with its chain and glow. */
  function drawLantern(state, time) {
    const lit = state.flags.lanternLit;
    const cx = 640; const topY = 96;
    context.strokeStyle = '#1c1208'; context.lineWidth = 5;
    context.beginPath(); context.moveTo(cx, 0); context.lineTo(cx, topY); context.stroke();
    const pulse = lit ? 0.75 + Math.sin(time * 3) * 0.1 : 0;
    if (lit) {
      const glow = context.createRadialGradient(cx, topY + 84, 8, cx, topY + 84, 190);
      glow.addColorStop(0, `rgba(255, 201, 94, ${0.5 * pulse + 0.25})`);
      glow.addColorStop(1, 'rgba(255, 201, 94, 0)');
      context.fillStyle = glow;
      context.beginPath(); context.arc(cx, topY + 84, 190, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#8a6a2a';
    context.beginPath(); context.moveTo(cx - 14, topY); context.lineTo(cx + 14, topY); context.lineTo(cx + 8, topY + 14); context.lineTo(cx - 8, topY + 14); context.closePath(); context.fill();
    context.fillStyle = lit ? PALETTE.flame : '#3a2c1a';
    roundRect(cx - 34, topY + 14, 68, 78, 10); context.fill();
    context.strokeStyle = '#5a4218'; context.lineWidth = 4;
    roundRect(cx - 34, topY + 14, 68, 78, 10); context.stroke();
    if (lit) {
      context.fillStyle = '#fff3c9';
      context.beginPath(); context.ellipse(cx, topY + 58, 10, 20, 0, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#8a6a2a';
    context.beginPath(); context.moveTo(cx - 20, topY + 92); context.lineTo(cx + 20, topY + 92); context.lineTo(cx + 12, topY + 104); context.lineTo(cx - 12, topY + 104); context.closePath(); context.fill();
  }

  /** The old chest, closed or open; the music box appears once it opens. */
  function drawChest(state) {
    const open = state.flags.chestOpen;
    const x = 950; const y = 400;
    context.fillStyle = '#2c1a10';
    context.fillRect(x - 12, y + 138, 254, 14);
    context.fillStyle = PALETTE.chest;
    roundRect(x, y + 30, 230, 130, 12); context.fill();
    context.strokeStyle = PALETTE.chestTrim; context.lineWidth = 4;
    context.strokeRect(x + 12, y + 30, 206, 130);
    if (open) {
      context.fillStyle = '#7a4a22';
      context.beginPath(); context.moveTo(x, y + 34); context.lineTo(x + 14, y - 52); context.lineTo(x + 216, y - 52); context.lineTo(x + 230, y + 34); context.closePath(); context.fill();
      context.fillStyle = '#3a2415';
      context.fillRect(x + 8, y + 30, 214, 12);
      drawMusicBox(state, x + 40, y - 44);
    } else {
      context.fillStyle = '#7a4a22';
      roundRect(x, y, 230, 44, 12); context.fill();
      context.strokeStyle = PALETTE.chestTrim; context.lineWidth = 4;
      roundRect(x, y, 230, 44, 12); context.stroke();
      context.fillStyle = '#c9a227';
      context.beginPath(); context.arc(x + 115, y + 40, 12, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#2c1a10';
      context.beginPath(); context.arc(x + 115, y + 40, 5, 0, Math.PI * 2); context.fill();
    }
  }

  /** The little brass music box with its winding key. */
  function drawMusicBox(state, x, y) {
    context.fillStyle = '#a07828';
    roundRect(x, y, 150, 62, 8); context.fill();
    context.strokeStyle = '#5a4218'; context.lineWidth = 3;
    roundRect(x, y, 150, 62, 8); context.stroke();
    context.fillStyle = '#d9b45a';
    context.beginPath(); context.arc(x + 132, y + 12, 10, 0, Math.PI * 2); context.fill();
    context.strokeStyle = '#5a4218'; context.lineWidth = 3;
    context.beginPath(); context.moveTo(x + 132, y + 2); context.lineTo(x + 132, y + 22); context.stroke();
    context.beginPath(); context.moveTo(x + 122, y + 12); context.lineTo(x + 142, y + 12); context.stroke();
    context.fillStyle = '#5a4218';
    context.font = font(22, FONT);
    context.textAlign = 'center';
    context.fillText('♪ ♫', x + 60, y + 40);
    if (state.flags.boxWound) {
      context.fillStyle = 'rgba(255, 223, 138, 0.9)';
      for (const note of state.notes) {
        context.font = font(20, FONT);
        context.textAlign = 'center';
        context.fillText('♪', note.x, note.y);
      }
    }
  }

  /** Marmalade the cat, asleep on the windowsill until spoken to. */
  function drawCat(state, time) {
    const x = 180; const y = 330;
    context.fillStyle = PALETTE.cat;
    context.beginPath(); context.ellipse(x + 100, y + 96, 78, 30, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(x + 158, y + 62, 30, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.moveTo(x + 138, y + 38); context.lineTo(x + 130, y + 8); context.lineTo(x + 152, y + 30); context.closePath(); context.fill();
    context.beginPath(); context.moveTo(x + 166, y + 36); context.lineTo(x + 176, y + 8); context.lineTo(x + 184, y + 32); context.closePath(); context.fill();
    // Tail, swaying slowly; faster when the music plays.
    const sway = state.flags.boxWound ? Math.sin(time * 5) * 14 : Math.sin(time * 1.2) * 5;
    context.strokeStyle = PALETTE.cat; context.lineWidth = 12; context.lineCap = 'round';
    context.beginPath(); context.moveTo(x + 28, y + 96); context.quadraticCurveTo(x - 6, y + 60, x + 8 + sway, y + 26); context.stroke();
    context.fillStyle = '#2c1a10';
    if (state.flags.metCat) {
      context.beginPath(); context.arc(x + 150, y + 58, 3, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(x + 168, y + 58, 3, 0, Math.PI * 2); context.fill();
    } else {
      context.beginPath(); context.arc(x + 150, y + 60, 5, Math.PI, 0); context.fill();
      context.beginPath(); context.arc(x + 168, y + 60, 5, Math.PI, 0); context.fill();
    }
    context.fillStyle = '#c96a7a';
    context.beginPath(); context.moveTo(x + 154, y + 70); context.lineTo(x + 164, y + 70); context.lineTo(x + 159, y + 76); context.closePath(); context.fill();
  }

  /** Mira, the lantern keeper: cloak, hair, and the small satchel at her hip. */
  function drawMira(state, time) {
    const bob = state.mira.walking ? Math.sin(time * 10) * 3 : Math.sin(time * 2) * 1.5;
    const x = state.mira.x; const feet = FIELD.floorY + 8 + bob * 0.2;
    context.fillStyle = PALETTE.miraCloak;
    context.beginPath();
    context.moveTo(x - 26, feet); context.lineTo(x - 16, feet - 118); context.lineTo(x + 16, feet - 118); context.lineTo(x + 26, feet);
    context.closePath(); context.fill();
    context.fillStyle = '#c9a227';
    context.fillRect(x - 26, feet - 8, 52, 5);
    context.fillStyle = PALETTE.miraSkin;
    context.beginPath(); context.arc(x, feet - 138, 17, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.miraHair;
    context.beginPath(); context.arc(x, feet - 142, 18, Math.PI, 0); context.fill();
    context.fillRect(x - 18, feet - 142, 8, 34);
    context.fillRect(x + 10, feet - 142, 8, 34);
    // Satchel and the hand that reaches for it.
    context.fillStyle = '#6b4423';
    roundRect(x + 18, feet - 66, 22, 28, 5); context.fill();
    context.fillStyle = PALETTE.miraSkin;
    context.beginPath(); context.arc(x + 20, feet - 92, 7, 0, Math.PI * 2); context.fill();
  }

  /** The pulsing glow and label over a hotspot; the hovered one gets its name tag. */
  function drawHotspots(state, hover, time) {
    for (const id of ['lantern', 'chest', 'cat']) {
      const h = HOTSPOTS[id];
      const pulse = 0.16 + Math.sin(time * 2 + h.x) * 0.07;
      context.strokeStyle = `rgba(255, 217, 122, ${pulse + (hover === id ? 0.45 : 0)})`;
      context.lineWidth = hover === id ? 4 : 2;
      context.setLineDash([10, 8]);
      roundRect(h.x - 8, h.y - 8, h.w + 16, h.h + 16, 16); context.stroke();
      context.setLineDash([]);
      if (hover === id) {
        const lx = Math.max(8, Math.min(FIELD.width - LABEL.w - 8, h.x + h.w / 2 - LABEL.w / 2));
        const ly = Math.max(8, h.y - LABEL.h - 10);
        context.fillStyle = 'rgba(36, 22, 8, 0.92)';
        roundRect(lx, ly, LABEL.w, LABEL.h, 8); context.fill();
        context.strokeStyle = PALETTE.hotspot; context.lineWidth = 2;
        roundRect(lx, ly, LABEL.w, LABEL.h, 8); context.stroke();
        text(h.label, lx + LABEL.w / 2, ly + 21, 18, PALETTE.hotspot, 'center', FONT_UI);
      }
    }
    if (state.flags.chestOpen) {
      const h = HOTSPOTS.musicBox;
      const pulse = 0.16 + Math.sin(time * 2 + h.x) * 0.07;
      context.strokeStyle = `rgba(255, 217, 122, ${pulse + (hover === 'musicBox' ? 0.45 : 0)})`;
      context.lineWidth = hover === 'musicBox' ? 4 : 2;
      context.setLineDash([10, 8]);
      roundRect(h.x - 8, h.y - 8, h.w + 16, h.h + 16, 16); context.stroke();
      context.setLineDash([]);
      if (hover === 'musicBox') {
        const lx = Math.max(8, Math.min(FIELD.width - LABEL.w - 8, h.x + h.w / 2 - LABEL.w / 2));
        const ly = Math.max(8, h.y - LABEL.h - 10);
        context.fillStyle = 'rgba(36, 22, 8, 0.92)';
        roundRect(lx, ly, LABEL.w, LABEL.h, 8); context.fill();
        context.strokeStyle = PALETTE.hotspot; context.lineWidth = 2;
        roundRect(lx, ly, LABEL.w, LABEL.h, 8); context.stroke();
        text(h.label, lx + LABEL.w / 2, ly + 21, 18, PALETTE.hotspot, 'center', FONT_UI);
      }
    }
  }

  /** The dialogue box: speaker, wrapped line, and a hint to click on. */
  function drawDialogue(state) {
    const d = DIALOGUE;
    context.fillStyle = PALETTE.panel;
    roundRect(d.x, d.y, d.w, d.h, 12); context.fill();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    roundRect(d.x, d.y, d.w, d.h, 12); context.stroke();
    context.fillStyle = PALETTE.hotspot;
    context.font = font(15, FONT_UI);
    context.textAlign = 'left';
    context.fillText(state.dialogue.speaker.toUpperCase(), d.x + 22, d.y + 26);
    context.fillStyle = PALETTE.text;
    context.font = font(21, FONT);
    const lines = wrapText(context, state.dialogue.text, d.w - 44);
    lines.slice(0, 2).forEach((line, i) => context.fillText(line, d.x + 22, d.y + 56 + i * 26));
    context.fillStyle = PALETTE.muted;
    context.font = font(14, FONT_UI);
    context.textAlign = 'right';
    context.fillText('click to continue', d.x + d.w - 18, d.y + d.h - 14);
  }

  /** The inventory strip: two objects, the selected one lifted and gold-rimmed. */
  function drawInventory(state) {
    const inv = INVENTORY;
    context.fillStyle = '#1c1208';
    roundRect(inv.x, inv.y, inv.w, inv.h, 12); context.fill();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    roundRect(inv.x, inv.y, inv.w, inv.h, 12); context.stroke();
    text('Satchel', inv.x + 20, inv.y + 46, 17, PALETTE.muted, 'left', FONT_UI);
    state.inventory.forEach((item, index) => {
      const sx = inv.x + 120 + index * (inv.slot + inv.gap);
      const sy = inv.y + 8;
      const selected = state.selected === item.id;
      context.fillStyle = selected ? '#3a2a12' : '#2c1e10';
      roundRect(sx, sy, inv.slot, inv.slot - 16, 10); context.fill();
      context.strokeStyle = selected ? PALETTE.hotspot : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 2;
      roundRect(sx, sy, inv.slot, inv.slot - 16, 10); context.stroke();
      if (item.id === 'key') {
        context.strokeStyle = '#d9b45a'; context.lineWidth = 5; context.lineCap = 'round';
        context.beginPath(); context.arc(sx + 26, sy + 28, 11, 0, Math.PI * 2); context.stroke();
        context.beginPath(); context.moveTo(sx + 36, sy + 28); context.lineTo(sx + 58, sy + 28); context.stroke();
        context.beginPath(); context.moveTo(sx + 50, sy + 28); context.lineTo(sx + 50, sy + 38); context.stroke();
        context.beginPath(); context.moveTo(sx + 58, sy + 28); context.lineTo(sx + 58, sy + 38); context.stroke();
      } else {
        context.fillStyle = PALETTE.paper;
        context.save();
        context.translate(sx + 38, sy + 30);
        context.rotate(-0.12);
        context.fillRect(-20, -14, 40, 28);
        context.strokeStyle = '#8a7a5a'; context.lineWidth = 2;
        context.beginPath(); context.moveTo(-13, -4); context.lineTo(13, -4); context.stroke();
        context.beginPath(); context.moveTo(-13, 4); context.lineTo(6, 4); context.stroke();
        context.restore();
        context.fillStyle = '#7a2e2e';
        context.beginPath(); context.arc(sx + 52, sy + 42, 6, 0, Math.PI * 2); context.fill();
      }
      // The name rides inside the slot, under the icon: the strip has no room below it.
      text(item.name, sx + inv.slot / 2, sy + 52, 11, selected ? PALETTE.hotspot : PALETTE.muted, 'center', FONT_UI);
    });
    text('Click an object to use it — the key fits the chest.', inv.x + inv.w - 20, inv.y + 46, 14, PALETTE.muted, 'right', FONT_UI);
  }

  // `scrim` darkens the scene behind the panel: heavy for the title, light for the
  // ending, so the lit attic and its fireflies still show through the win.
  function drawPanel(title, lines, prompt, scrim) {
    const w = 640;
    const h = 150 + lines.length * 34;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = `rgba(20, 12, 6, ${scrim})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 14); context.fill();
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 2;
    roundRect(x, y, w, h, 14); context.stroke();
    text(title, FIELD.width / 2, y + 66, 40, PALETTE.text, 'center');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 112 + i * 34, 20, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 28, 20, PALETTE.hotspot, 'center');
  }

  /** Paint one frame: the room, its people and things, then the HUD for the screen. */
  function draw(state, screen, hover, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRoom(state, time);
    drawCat(state, time);
    drawChest(state);
    drawLantern(state, time);
    drawMira(state, time);
    if (screen === SCREEN_TITLE) {
      drawDialogue(state);
      drawInventory(state);
      drawPanel('The Lantern Keeper’s Attic', [
        'Mira has come home to her grandmother’s attic.',
        'Light the lantern. Open the chest. Wind the music box.',
        'Marmalade the cat remembers everything — ask him.',
      ], 'Click anywhere to begin', 0.82);
      return;
    }
    drawHotspots(state, hover, time);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_END) {
      const done = [
        state.flags.lanternLit ? 'Lantern lit' : 'Lantern dark',
        state.flags.chestOpen ? 'Chest opened' : 'Chest shut',
        state.flags.boxWound ? 'Music box wound' : 'Music box silent',
      ].join('  ·  ');
      drawPanel('The attic remembers.', [
        'The tune, the light, the old cedar smell —',
        'for a moment Grandmother is here again.',
        done,
      ], 'Click to play again', 0.45);
      for (const fly of state.fireflies) {
        context.fillStyle = `rgba(255, 223, 138, ${0.4 + Math.sin(fly.phase * 2) * 0.3})`;
        context.beginPath(); context.arc(fly.x, fly.y, fly.r, 0, Math.PI * 2); context.fill();
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
