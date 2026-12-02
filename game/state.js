// Game state: one plain object holding everything a save would need.
// Beds keep their crop and soil moisture between days; nothing resets overnight
// except the day counter itself.
import { CROP_ORDER } from './crops.js';

export const BED_COUNT = 12;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const STARTING_COINS = 60;

export function createNewGame() {
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = 2;
    harvest[id] = 0;
  }
  return {
    screen: 'title', // 'title' | 'play' | 'summary'
    day: 1,
    coins: STARTING_COINS,
    seeds,
    harvest,
    beds: Array.from({ length: BED_COUNT }, () => ({ crop: null, moisture: 35 })),
    tool: 'can', // 'can' or a crop id
    hoverBed: -1,
    mouseX: 0,
    mouseY: 0,
    mouseInside: false,
    message: 'Welcome to Garden Bloom! Pick a seed, plant it, water it.',
    messageUntil: 0,
    muted: false,
    totalEarned: 0,
    totalHarvested: 0,
    totalPlanted: 0,
    rainedToday: false,
    particles: [],
    best: loadBestScore(),
    showHelp: false,
  };
}

/** Best final-coins score kept in local storage (best effort, never required). */
export function loadBestScore() {
  try {
    return Number(window.localStorage.getItem('garden-bloom-best') || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    window.localStorage.setItem('garden-bloom-best', String(score));
  } catch {
    // Storage is a nicety, not part of the game.
  }
}
