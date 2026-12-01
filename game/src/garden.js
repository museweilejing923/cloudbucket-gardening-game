// Beds, soil moisture, overnight growth, weeds and the day loop rules.
// One job: the garden's state and every rule that changes it.

import { CROPS, CROP_ORDER, ORDERS, SEASON_DAYS, isCompanionPair, isHappy, isRainDay, isRipe, priceOn } from './crops.js';
import { makeRng } from './rng.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;
export const CAN_CAPACITY = 6;
export const BARREL_CAP = 12;
export const DAY_ENERGY = 10;

// Bed rectangles inside the garden canvas (778x512), beds are the hero.
export const BED_LAYOUT = { x0: 12, y0: 70, w: 178, h: 124, gapX: 14, gapY: 12 };

export function bedRect(i) {
  const col = i % BED_COLS;
  const row = Math.floor(i / BED_COLS);
  return {
    x: BED_LAYOUT.x0 + col * (BED_LAYOUT.w + BED_LAYOUT.gapX),
    y: BED_LAYOUT.y0 + row * (BED_LAYOUT.h + BED_LAYOUT.gapY),
    w: BED_LAYOUT.w,
    h: BED_LAYOUT.h,
    col,
    row,
  };
}

export function bedCenter(i) {
  const r = bedRect(i);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function neighboursOf(i) {
  const col = i % BED_COLS;
  const row = Math.floor(i / BED_COLS);
  const out = [];
  if (col > 0) out.push(i - 1);
  if (col < BED_COLS - 1) out.push(i + 1);
  if (row > 0) out.push(i - BED_COLS);
  if (row < BED_ROWS - 1) out.push(i + BED_COLS);
  return out;
}

function emptyBasket() {
  const basket = {};
  for (const id of CROP_ORDER) basket[id] = 0;
  return basket;
}

export function createSeason(seed) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({ crop: null, growth: 0, moisture: 1, weed: false });
  }
  return {
    seed,
    rng: makeRng(seed),
    day: 1,
    coins: 40,
    energy: DAY_ENERGY,
    can: CAN_CAPACITY,
    barrel: 8,
    seeds: { sunbean: 4, lettuce: 2, pepper: 1, melon: 0, star: 0 },
    basket: emptyBasket(),
    beds,
    orderIndex: 0,
    orderProgress: 0,
    orderDone: [],
    totalHarvests: 0,
    pairsMade: 0,
    raining: false,
    banner: '',
    over: false,
    finalCoins: 0,
  };
}

export function currentOrder(state) {
  return state.orderIndex < ORDERS.length ? ORDERS[state.orderIndex] : null;
}

// Active companion links: adjacent, compatible, and both crops happy.
export function activePairs(state) {
  const pairs = [];
  for (let i = 0; i < BED_COUNT; i++) {
    const a = state.beds[i];
    if (!a.crop || a.weed) continue;
    for (const j of neighboursOf(i)) {
      if (j <= i) continue;
      const b = state.beds[j];
      if (!b.crop || b.weed) continue;
      if (!isCompanionPair(a.crop, b.crop)) continue;
      if (isHappy(a.crop, a.moisture) && isHappy(b.crop, b.moisture)) {
        pairs.push([i, j]);
      }
    }
  }
  return pairs;
}

export function pairedBeds(state) {
  const set = new Set();
  for (const [i, j] of activePairs(state)) {
    set.add(i);
    set.add(j);
  }
  return set;
}

export function canAfford(state, energy) {
  return state.energy >= energy;
}

export function plantSeed(state, bedIndex, cropId) {
  const bed = state.beds[bedIndex];
  if (bed.crop || bed.weed) return { ok: false, why: 'Bed is busy' };
  if (state.seeds[cropId] <= 0) return { ok: false, why: 'No seeds — buy some' };
  if (!canAfford(state, 1)) return { ok: false, why: 'No energy left today' };
  state.seeds[cropId] -= 1;
  state.energy -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  return { ok: true };
}

export function pourWater(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.can <= 0) return { ok: false, why: 'Can is empty — refill it' };
  if (!canAfford(state, 1)) return { ok: false, why: 'No energy left today' };
  state.can -= 1;
  state.energy -= 1;
  bed.moisture = Math.min(3, bed.moisture + 1);
  return { ok: true, moisture: bed.moisture };
}

export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) return { ok: false, why: 'Can is already full' };
  if (state.barrel < 2) return { ok: false, why: 'Rain barrel is too low — wait for rain' };
  if (!canAfford(state, 2)) return { ok: false, why: 'Refill needs 2 energy' };
  state.energy -= 2;
  state.barrel -= 2;
  state.can = CAN_CAPACITY;
  return { ok: true };
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return { ok: false, why: 'Nothing planted here' };
  if (!isRipe(bed.crop, bed.growth)) return { ok: false, why: 'Not ripe yet' };
  if (!canAfford(state, 1)) return { ok: false, why: 'No energy left today' };
  const cropId = bed.crop;
  state.energy -= 1;
  state.basket[cropId] += 1;
  state.totalHarvests += 1;
  const order = currentOrder(state);
  if (order && order.crop === cropId) state.orderProgress += 1;
  bed.crop = null;
  bed.growth = 0;
  return { ok: true, cropId, value: priceOn(state.day, cropId) };
}

export function pullWeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.weed) return { ok: false, why: 'No weed here' };
  if (!canAfford(state, 1)) return { ok: false, why: 'No energy left today' };
  state.energy -= 1;
  bed.weed = false;
  return { ok: true };
}

export function buySeed(state, cropId) {
  const cost = CROPS[cropId].cost;
  if (state.coins < cost) return { ok: false, why: `Need ${cost} coins` };
  state.coins -= cost;
  state.seeds[cropId] += 1;
  return { ok: true };
}

export function basketValue(state) {
  let total = 0;
  for (const id of CROP_ORDER) total += state.basket[id] * priceOn(state.day, id);
  return total;
}

// Morning: rain wets every bed, fills the barrel and refills the can free.
export function startDay(state) {
  state.energy = DAY_ENERGY;
  state.raining = isRainDay(state.day);
  if (state.raining) {
    for (const bed of state.beds) bed.moisture = Math.min(3, bed.moisture + 1);
    state.barrel = Math.min(BARREL_CAP, state.barrel + 3);
    state.can = CAN_CAPACITY;
    state.banner = 'Rain! Can refilled';
  } else {
    state.banner = '';
  }
  return { rained: state.raining };
}

// Night: growth (with companion bonus), evaporation, weeds, sales, orders.
export function endDay(state) {
  const pairs = activePairs(state);
  const paired = pairedBeds(state);
  state.pairsMade += pairs.length;
  const grew = [];
  for (let i = 0; i < BED_COUNT; i++) {
    const bed = state.beds[i];
    if (!bed.crop || bed.weed) continue;
    if (!isHappy(bed.crop, bed.moisture)) continue;
    let gain = 1;
    if (paired.has(i)) gain += 1;
    bed.growth = Math.min(CROPS[bed.crop].days, bed.growth + gain);
    grew.push(i);
  }
  for (const bed of state.beds) bed.moisture = Math.max(0, bed.moisture - 1);

  // About one weed a night on a random bed.
  let weedBed = -1;
  if (state.rng.chance(0.7)) {
    weedBed = state.rng.int(BED_COUNT);
    state.beds[weedBed].weed = true;
  }

  // Sell the basket at today's season prices.
  const sales = [];
  let salesTotal = 0;
  for (const id of CROP_ORDER) {
    const n = state.basket[id];
    if (n <= 0) continue;
    const each = priceOn(state.day, id);
    sales.push({ cropId: id, n, each, total: n * each });
    salesTotal += n * each;
  }
  state.coins += salesTotal;
  state.basket = emptyBasket();

  // Check the market order.
  let orderResult = null;
  const order = currentOrder(state);
  if (order) {
    if (state.orderProgress >= order.need) {
      state.coins += order.bonus;
      orderResult = { ok: true, bonus: order.bonus, text: order.text };
      state.orderDone.push(state.orderIndex);
      state.orderIndex += 1;
      state.orderProgress = 0;
    } else if (state.day >= order.by) {
      orderResult = { ok: false, bonus: 0, text: order.text };
      state.orderIndex += 1;
      state.orderProgress = 0;
    }
  }

  const finishedDay = state.day;
  if (state.day >= SEASON_DAYS) {
    state.over = true;
    state.finalCoins = state.coins;
  } else {
    state.day += 1;
    startDay(state);
  }
  return { finishedDay, grew, pairs: pairs.length, weedBed, sales, salesTotal, orderResult, rained: state.raining, over: state.over };
}
