// Crop table, season weeks, market orders and companion rules.
// One job: what grows, how fast, what it sells for, and who pairs well.

export const CROPS = {
  sunbean: {
    id: 'sunbean', name: 'Sunbean', cost: 4, days: 2, price: 11, thirst: 1,
    bonusWeek: 1, bonusMult: 1.5, hue: '#57a639', fruit: '#8fd14f',
    blurb: 'Fast green pods on a vine pole. Likes moist soil.',
  },
  lettuce: {
    id: 'lettuce', name: 'Frost Lettuce', cost: 5, days: 3, price: 16, thirst: 2,
    bonusWeek: 0, bonusMult: 1, hue: '#a8d08d', fruit: '#d9edc2',
    blurb: 'Pale rosette. Loves wet soil, wilts when dry.',
  },
  pepper: {
    id: 'pepper', name: 'Ember Pepper', cost: 8, days: 4, price: 27, thirst: 0,
    bonusWeek: 2, bonusMult: 1.5, hue: '#3e7d3a', fruit: '#e2483d',
    blurb: 'Red lantern peppers. Loves dry soil; soggy stalls it.',
  },
  melon: {
    id: 'melon', name: 'Moonmelon', cost: 14, days: 6, price: 52, thirst: 1,
    bonusWeek: 3, bonusMult: 1.5, hue: '#4c6b4f', fruit: '#3b4a8f',
    blurb: 'Slow indigo melon with a crescent mark. Big payoff.',
  },
  star: {
    id: 'star', name: 'Starflower', cost: 10, days: 5, price: 38, thirst: 1,
    bonusWeek: 4, bonusMult: 2, hue: '#7a9e43', fruit: '#f5b921',
    blurb: 'Golden star blooms. Boosts every neighbour.',
  },
};

export const CROP_ORDER = ['sunbean', 'lettuce', 'pepper', 'melon', 'star'];

export const WEEKS = [
  { n: 1, name: 'Sprout Week', bonusCrop: 'sunbean', mult: 1.5 },
  { n: 2, name: 'Sun Week', bonusCrop: 'pepper', mult: 1.5 },
  { n: 3, name: 'Moon Week', bonusCrop: 'melon', mult: 1.5 },
  { n: 4, name: 'Festival Week', bonusCrop: 'star', mult: 2 },
];

export const SEASON_DAYS = 28;
export const RAIN_DAYS = [3, 6, 9, 13, 17, 21, 24, 27];

export const ORDERS = [
  { crop: 'sunbean', need: 2, by: 5, bonus: 15, text: 'Deliver 2 Sunbeans by Day 5' },
  { crop: 'pepper', need: 3, by: 12, bonus: 40, text: 'Deliver 3 Ember Peppers by Day 12' },
  { crop: 'melon', need: 2, by: 20, bonus: 60, text: 'Deliver 2 Moonmelons by Day 20' },
  { crop: 'star', need: 3, by: 28, bonus: 80, text: 'Deliver 3 Starflowers by Day 28' },
];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ripe'];

export function weekOf(day) {
  return Math.min(4, Math.floor((day - 1) / 7) + 1);
}

export function weekInfo(day) {
  return WEEKS[weekOf(day) - 1];
}

export function isRainDay(day) {
  return RAIN_DAYS.includes(day);
}

// Sale price on a given day: the week's bonus crop earns its multiplier.
export function priceOn(day, cropId) {
  const crop = CROPS[cropId];
  const week = weekInfo(day);
  const mult = week.bonusCrop === cropId ? week.mult : 1;
  return Math.round(crop.price * mult);
}

export function bonusMultOn(day, cropId) {
  const week = weekInfo(day);
  return week.bonusCrop === cropId ? week.mult : 1;
}

// Growth stage 0..4 from growth points; ripe once points reach days.
export function stageOf(cropId, growth) {
  const crop = CROPS[cropId];
  if (growth >= crop.days) return 4;
  return Math.min(3, Math.floor((growth / crop.days) * 5));
}

export function isRipe(cropId, growth) {
  return growth >= CROPS[cropId].days;
}

// The moisture band a crop is happy in: thirst 0 dry, 1 moist, 2 wet.
export function isHappy(cropId, moisture) {
  const thirst = CROPS[cropId].thirst;
  if (thirst === 0) return moisture <= 1;
  if (thirst === 1) return moisture >= 1;
  return moisture >= 2;
}

export function moodOf(cropId, moisture) {
  if (isHappy(cropId, moisture)) return 'happy';
  return CROPS[cropId].thirst === 0 ? 'soggy' : 'thirsty';
}

// Companion pairs: bean shades pepper, lettuce cools melon, star helps all.
export function isCompanionPair(a, b) {
  if (!a || !b) return false;
  if (a === 'star' || b === 'star') return true;
  const pair = [a, b].sort().join('+');
  return pair === 'pepper+sunbean' || pair === 'lettuce+melon';
}

export function gradeOf(coins) {
  if (coins >= 600) return 'S';
  if (coins >= 450) return 'A';
  if (coins >= 300) return 'B';
  return 'C';
}
