// Season calendar: four seasons, seven days each, one featured crop per season.
// The featured crop sells for double while its season lasts, so the choice of
// what to plant now is always weighed against what the season rewards.
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

export const SEASONS = [
  { id: 'spring', name: 'Spring', bonusCrop: 'lettuce', sky: '#bfe3c0', accent: '#5da85f' },
  { id: 'summer', name: 'Summer', bonusCrop: 'tomato', sky: '#ffe9a8', accent: '#e0a100' },
  { id: 'autumn', name: 'Autumn', bonusCrop: 'pumpkin', sky: '#ffd9b0', accent: '#d2691e' },
  { id: 'winter', name: 'Winter', bonusCrop: 'carrot', sky: '#cfe8f5', accent: '#5b8fb9' },
];

/** Season object for a given day number (1-based). */
export function seasonOfDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

/** Day number inside its season (1-based). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Index of the season a day belongs to (0-based). */
export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Sell price of one harvested crop on a given day (season bonus doubles it). */
export function sellPriceOf(cropId, day, crops) {
  const base = crops[cropId].sellPrice;
  return seasonOfDay(day).bonusCrop === cropId ? base * 2 : base;
}

/** True when the crop is the current season's featured crop. */
export function isSeasonBonus(cropId, day) {
  return seasonOfDay(day).bonusCrop === cropId;
}
