// Crop catalogue: every crop's growth time, prices and drawing colours.
// A crop's payoff schedule is its identity: fast and cheap versus slow and rich.
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'pumpkin'];

export const CROPS = {
  lettuce: {
    id: 'lettuce',
    name: 'Lettuce',
    days: 1,
    seedCost: 3,
    sellPrice: 8,
    leaf: '#69b34c',
    leafDark: '#4c8a38',
    fruit: '#a8e063',
    blurb: '1 day · quick cash',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    days: 2,
    seedCost: 6,
    sellPrice: 16,
    leaf: '#58a34a',
    leafDark: '#3e7a33',
    fruit: '#ed8b33',
    blurb: '2 days · steady',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    days: 3,
    seedCost: 10,
    sellPrice: 30,
    leaf: '#3f9142',
    leafDark: '#2c6b2e',
    fruit: '#e5484d',
    blurb: '3 days · juicy',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 5,
    seedCost: 16,
    sellPrice: 55,
    leaf: '#4c9a3f',
    leafDark: '#35702c',
    fruit: '#f08c1e',
    blurb: '5 days · big prize',
  },
};

/** Growth stage of a planted crop: 0 seed, 1 sprout, 2 growing, 3 ready. */
export function growthStageOf(crop) {
  if (!crop) return -1;
  const def = CROPS[crop.type];
  if (crop.age >= def.days) return 3;
  if (crop.age >= Math.ceil(def.days * 0.66)) return 2;
  if (crop.age >= 1) return 1;
  return 0;
}

/** True when the crop has finished growing and can be picked. */
export function isReadyToHarvest(crop) {
  return !!crop && crop.age >= CROPS[crop.type].days;
}
