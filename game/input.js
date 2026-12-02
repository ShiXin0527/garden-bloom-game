// Mouse and keyboard input: hit-tests the same rectangles render.js draws,
// then calls the matching bed action. A click always does the obvious thing
// for the bed under it: plant a seed, water the soil, or pick a ripe crop.
import { CROPS, CROP_ORDER, isReadyToHarvest } from './crops.js';
import { createNewGame } from './state.js';
import {
  buySeed,
  endDay,
  harvestBed,
  plantSeed,
  sellHarvest,
  waterBed,
  showMessage,
  bedPosition,
} from './beds.js';
import { playSound } from './audio.js';
import {
  VIEW_W,
  VIEW_H,
  TOOL_IDS,
  startButtonRect,
  againButtonRect,
  endDayButtonRect,
  soundButtonRect,
  restartButtonRect,
  sellButtonRect,
  seedRowRect,
  buySeedRect,
  toolRect,
} from './render.js';

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * VIEW_W) / rect.width,
    y: ((event.clientY - rect.top) * VIEW_H) / rect.height,
  };
}

/** Wire mouse and keyboard to the game. `session` holds the live state object. */
export function attachInput(canvas, session) {
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(canvas, event);
    const state = session.state;
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseInside = true;
    state.hoverBed = bedAt(p);
  });

  canvas.addEventListener('mouseleave', () => {
    session.state.mouseInside = false;
    session.state.hoverBed = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = toLogical(canvas, event);
    handleClick(session, p);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handleKey(session, event.key.toLowerCase());
  });
}

function bedAt(p) {
  for (let i = 0; i < 12; i++) {
    const b = bedPosition(i);
    if (inside(p, b)) return i;
  }
  return -1;
}

function startPlaying(session) {
  session.state.screen = 'play';
  playSound(session.state, 'day');
}

function handleClick(session, p) {
  const state = session.state;
  if (state.screen === 'title') {
    if (inside(p, startButtonRect())) startPlaying(session);
    return;
  }
  if (state.screen === 'summary') {
    if (inside(p, againButtonRect())) {
      session.state = createNewGame();
      session.state.screen = 'play';
      playSound(session.state, 'day');
    }
    return;
  }

  // Top bar buttons.
  if (inside(p, endDayButtonRect())) return finishDay(session);
  if (inside(p, soundButtonRect())) {
    state.muted = !state.muted;
    if (!state.muted) playSound(state, 'click');
    return;
  }
  if (inside(p, restartButtonRect())) {
    session.state = createNewGame();
    session.state.screen = 'play';
    playSound(session.state, 'day');
    return;
  }

  // Sell button.
  if (inside(p, sellButtonRect())) {
    if (sellHarvest(state) > 0) playSound(state, 'coin');
    else playSound(state, 'error');
    return;
  }

  // Seed shop: the + button buys, the row itself picks the seed up.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (inside(p, buySeedRect(i))) {
      if (buySeed(state, CROP_ORDER[i])) playSound(state, 'buy');
      else playSound(state, 'error');
      return;
    }
  }
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (inside(p, seedRowRect(i))) {
      state.tool = CROP_ORDER[i];
      playSound(state, 'click');
      return;
    }
  }

  // Tool tray.
  for (let i = 0; i < TOOL_IDS.length; i++) {
    if (inside(p, toolRect(i))) {
      state.tool = TOOL_IDS[i];
      playSound(state, 'click');
      return;
    }
  }

  // Beds: the click does the obvious thing for what is in the bed.
  const bedIndex = bedAt(p);
  if (bedIndex < 0) return;
  const bed = state.beds[bedIndex];
  if (bed.crop && isReadyToHarvest(bed.crop)) {
    if (harvestBed(state, bedIndex)) playSound(state, 'harvest');
    return;
  }
  if (state.tool === 'can') {
    if (bed.crop || bed.moisture < 100) {
      if (waterBed(state, bedIndex)) playSound(state, 'water');
    } else {
      showMessage(state, 'Nothing to water here — plant a seed first.');
    }
    return;
  }
  const cropId = state.tool;
  if (CROPS[cropId]) {
    if (bed.crop) {
      showMessage(state, 'That bed is already planted.');
      playSound(state, 'error');
    } else if (plantSeed(state, bedIndex)) {
      playSound(state, 'plant');
    } else {
      playSound(state, 'error');
    }
  }
}

function handleKey(session, key) {
  const state = session.state;
  if (key === 'enter') {
    if (state.screen === 'title') return startPlaying(session);
    if (state.screen === 'summary') {
      session.state = createNewGame();
      session.state.screen = 'play';
      playSound(session.state, 'day');
    }
    return;
  }
  if (key === 'm') {
    state.muted = !state.muted;
    return;
  }
  if (key === 'r') {
    session.state = createNewGame();
    session.state.screen = 'play';
    playSound(session.state, 'day');
    return;
  }
  if (state.screen !== 'play') return;
  if (key >= '1' && key <= '4') {
    state.tool = CROP_ORDER[Number(key) - 1];
    playSound(state, 'click');
    return;
  }
  if (key === 'q') {
    state.tool = 'can';
    playSound(state, 'click');
    return;
  }
  if (key === 'n' || key === ' ') {
    finishDay(session);
    return;
  }
  if (key === 's') {
    if (sellHarvest(state) > 0) playSound(state, 'coin');
    else playSound(state, 'error');
    return;
  }
}

function finishDay(session) {
  const result = endDay(session.state);
  if (result === 'year-over') playSound(session.state, 'day');
  else if (result === 'rain') playSound(session.state, 'rain');
  else playSound(session.state, 'day');
}
