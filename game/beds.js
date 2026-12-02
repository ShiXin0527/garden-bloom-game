// Bed actions: plant, water, harvest, buy seeds, sell the harvest, end the day.
// Every action answers at once: the bed changes the moment it is clicked.
import { CROPS, CROP_ORDER, isReadyToHarvest } from './crops.js';
import {
  DAYS_PER_SEASON,
  TOTAL_DAYS,
  seasonIndexOfDay,
  seasonOfDay,
  sellPriceOf,
} from './calendar.js';
import { saveBestScore } from './state.js';

export function showMessage(state, text, seconds = 3) {
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
}

/** Plant the selected seed in an empty bed. Returns true when planted. */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const cropId = state.tool;
  if (!CROPS[cropId]) return false;
  if (bed.crop) {
    showMessage(state, 'That bed is already planted.');
    return false;
  }
  if (state.seeds[cropId] <= 0) {
    showMessage(state, `No ${CROPS[cropId].name} seeds left — buy more in the shop.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = { type: cropId, age: 0 };
  state.totalPlanted += 1;
  spawnPuffs(state, bedIndex, '#8a6a4a');
  showMessage(state, `Planted ${CROPS[cropId].name}. Water it to help it grow!`);
  return true;
}

/** Water a bed: soil moisture jumps to full and stays until it dries out. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.moisture >= 100) {
    showMessage(state, 'That soil is already soaked.');
    return false;
  }
  bed.moisture = 100;
  spawnDrops(state, bedIndex);
  showMessage(state, 'Watered! Moist soil grows crops overnight.');
  return true;
}

/** Pick a ripe crop into the harvest basket. Returns true when picked. */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return false;
  if (!isReadyToHarvest(bed.crop)) {
    showMessage(state, `${CROPS[bed.crop.type].name} is not ripe yet — give it another day.`);
    return false;
  }
  const cropId = bed.crop.type;
  state.harvest[cropId] += 1;
  state.totalHarvested += 1;
  bed.crop = null;
  spawnSparkles(state, bedIndex, CROPS[cropId].fruit);
  showMessage(state, `Harvested ${CROPS[cropId].name}! Sell it from the basket.`);
  return true;
}

/** Buy one seed of a crop when the player can afford it. */
export function buySeed(state, cropId) {
  const def = CROPS[cropId];
  if (state.coins < def.seedCost) {
    showMessage(state, `Not enough coins for ${def.name} seeds (${def.seedCost}c).`);
    return false;
  }
  state.coins -= def.seedCost;
  state.seeds[cropId] += 1;
  showMessage(state, `Bought 1 ${def.name} seed for ${def.seedCost} coins.`);
  return true;
}

/** Sell everything in the harvest basket at today's prices. */
export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n > 0) {
      total += n * sellPriceOf(id, state.day, CROPS);
      count += n;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) {
    showMessage(state, 'Basket is empty — harvest something first.');
    return 0;
  }
  state.coins += total;
  state.totalEarned += total;
  showMessage(state, `Sold ${count} crops for ${total} coins!`);
  return total;
}

/** Total value of the harvest basket at today's prices. */
export function basketValue(state) {
  let total = 0;
  for (const id of CROP_ORDER) total += state.harvest[id] * sellPriceOf(id, state.day, CROPS);
  return total;
}

/**
 * End the day: crops on moist soil grow, soil dries a little, rain may fall,
 * and the season may turn. After day 28 the year is over and the summary shows.
 */
export function endDay(state, random = Math.random) {
  const seasonBefore = seasonIndexOfDay(state.day);
  const rained = random() < 0.25;
  state.rainedToday = rained;
  for (const bed of state.beds) {
    if (rained) bed.moisture = 100;
    if (bed.crop && bed.moisture >= 40) bed.crop.age += 1;
    bed.moisture = Math.max(0, bed.moisture - 35);
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.screen = 'summary';
    if (state.coins > state.best) {
      state.best = state.coins;
      saveBestScore(state.coins);
    }
    return 'year-over';
  }
  const seasonAfter = seasonIndexOfDay(state.day);
  if (seasonAfter !== seasonBefore) {
    const season = seasonOfDay(state.day);
    showMessage(
      state,
      `${season.name} has arrived! ${CROPS[season.bonusCrop].name} sells for DOUBLE all season.`,
      5,
    );
  } else if (rained) {
    showMessage(state, `Day ${state.day}: overnight rain soaked every bed. Free watering!`, 4);
  } else {
    showMessage(state, `Day ${state.day} — ${seasonOfDay(state.day).name}, day ${((state.day - 1) % DAYS_PER_SEASON) + 1} of ${DAYS_PER_SEASON}.`, 3);
  }
  return rained ? 'rain' : 'day';
}

// ---- particles: little bursts that make each action feel answered ----

function bedCenter(state, bedIndex) {
  const { x, y } = bedPosition(bedIndex);
  return { x: x + 105, y: y + 80 };
}

// Bed geometry lives here too so particles and hit-testing agree on one source.
export function bedPosition(bedIndex) {
  const col = bedIndex % 4;
  const row = Math.floor(bedIndex / 4);
  return { x: 24 + col * 226, y: 84 + row * 176, w: 210, h: 160 };
}

function spawnPuffs(state, bedIndex, color) {
  const c = bedCenter(state, bedIndex);
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      x: c.x + (Math.random() - 0.5) * 60,
      y: c.y + 30,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 40,
      life: 0.6,
      maxLife: 0.6,
      color,
      size: 4 + Math.random() * 4,
    });
  }
}

function spawnDrops(state, bedIndex) {
  const c = bedCenter(state, bedIndex);
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      x: c.x + (Math.random() - 0.5) * 120,
      y: c.y - 60 - Math.random() * 30,
      vx: (Math.random() - 0.5) * 20,
      vy: 90 + Math.random() * 60,
      life: 0.7,
      maxLife: 0.7,
      color: '#4aa3df',
      size: 3 + Math.random() * 3,
    });
  }
}

function spawnSparkles(state, bedIndex, color) {
  const c = bedCenter(state, bedIndex);
  for (let i = 0; i < 14; i++) {
    state.particles.push({
      x: c.x,
      y: c.y,
      vx: (Math.random() - 0.5) * 120,
      vy: -40 - Math.random() * 90,
      life: 0.8,
      maxLife: 0.8,
      color,
      size: 3 + Math.random() * 4,
    });
  }
}

/** Advance all particles by dt seconds, dropping the dead ones. */
export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
