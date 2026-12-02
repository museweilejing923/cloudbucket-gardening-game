// Deterministic screenshot scenes: real garden states staged through
// the game's own state shape, one per ?shot= name. One job: the shots.

import { bedCenter } from './garden.js';

function plantAt(state, i, crop, growth, moisture) {
  state.beds[i].crop = crop;
  state.beds[i].growth = growth;
  state.beds[i].moisture = moisture;
  state.beds[i].weed = false;
}

function setBasket(state, counts) {
  for (const id of Object.keys(state.basket)) state.basket[id] = counts[id] || 0;
}

function popupAt(view, bedIndex, text, color) {
  const c = bedCenter(bedIndex);
  view.popups.push({ x: c.x, y: c.y - 56, text, color, life: 1 });
}

function popupXY(view, x, y, text, color) {
  view.popups.push({ x, y, text, color, life: 1 });
}

export function stageCover(state, view) {
  state.day = 9;
  state.coins = 186;
  state.energy = 6;
  state.can = 4;
  state.barrel = 7;
  state.seeds = { sunbean: 3, lettuce: 2, pepper: 1, melon: 1, star: 0 };
  state.orderIndex = 1;
  state.orderProgress = 2;
  state.totalHarvests = 11;
  state.pairsMade = 5;
  setBasket(state, { pepper: 2, sunbean: 1 });
  // Tidy blocks of one crop each, staged for exactly six companion
  // pairs (4-8, 5-9, 6-10, 7-11, 8-9, 10-11): all five crops and all five
  // growth stages on show, arcs short and never crossing a face.
  // Bed 1 is soggy with a weed, bed 3 thirsty, so the pest and mood
  // depth reads in the poster shot too. The seed mound sits on bed 9
  // where it is fully visible, and bed 11 carries a low starflower
  // sprout whose face stays clear above the watering can.
  plantAt(state, 0, 'pepper', 4, 1);
  plantAt(state, 1, 'pepper', 3, 3);
  plantAt(state, 2, 'lettuce', 3, 2);
  plantAt(state, 3, 'lettuce', 2, 0);
  plantAt(state, 4, 'melon', 4, 1);
  plantAt(state, 5, 'melon', 3, 2);
  plantAt(state, 6, 'sunbean', 2, 1);
  plantAt(state, 7, 'sunbean', 1, 2);
  plantAt(state, 8, 'star', 3, 1);
  plantAt(state, 9, 'lettuce', 0, 2);
  plantAt(state, 10, 'pepper', 1, 0);
  plantAt(state, 11, 'star', 1, 1);
  state.beds[1].weed = true;
  // Pour on the dry pepper sprout so the splash lands low-centre and
  // the little sprout wears its joyful face for the poster shot.
  view.pourBed = 10;
  view.pourT = 0.5;
  // Popups sit in clear sky/gap space: +41 right of the sun, +11 in
  // the gap above the sunbean pole — neither overlaps sun, stars or
  // a crop face.
  popupXY(view, 152, 66, '+41', '#ffd94d');
  popupXY(view, 562, 202, '+11', '#b7e28a');
}

export function stageRain(state, view) {
  state.day = 6;
  state.coins = 92;
  state.energy = 9;
  state.can = 6;
  state.barrel = 12;
  state.raining = true;
  state.banner = 'Rain! Can refilled';
  state.seeds = { sunbean: 2, lettuce: 3, pepper: 1, melon: 0, star: 0 };
  state.orderIndex = 0;
  state.orderProgress = 1;
  state.totalHarvests = 4;
  state.pairsMade = 1;
  setBasket(state, { lettuce: 1 });
  plantAt(state, 0, 'lettuce', 3, 3);
  plantAt(state, 1, 'lettuce', 2, 2);
  plantAt(state, 2, 'sunbean', 1, 2);
  plantAt(state, 3, 'pepper', 2, 3);
  plantAt(state, 4, 'melon', 1, 2);
  plantAt(state, 5, 'lettuce', 2, 3);
  plantAt(state, 6, 'sunbean', 2, 2);
  plantAt(state, 7, 'pepper', 1, 2);
  plantAt(state, 8, 'sunbean', 0, 3);
  plantAt(state, 9, 'melon', 2, 2);
  plantAt(state, 10, 'lettuce', 1, 2);
  plantAt(state, 11, 'star', 1, 2);
  // A weed on the pepper bed: the pest depth shows in the rain shot.
  state.beds[3].weed = true;
  view.pourBed = -1;
  view.pourT = 0;
}

export function stageFestival(state, view) {
  state.day = 24;
  state.coins = 412;
  state.energy = 7;
  state.can = 3;
  state.barrel = 5;
  state.raining = true;
  state.banner = 'Rain! Can refilled';
  state.seeds = { sunbean: 1, lettuce: 1, pepper: 2, melon: 1, star: 2 };
  state.orderIndex = 3;
  state.orderProgress = 2;
  state.totalHarvests = 29;
  state.pairsMade = 14;
  setBasket(state, { star: 2, melon: 1, pepper: 2, sunbean: 1, lettuce: 1 });
  // Festival restage: exactly six companion pairs (0-1, 2-3, 6-7,
  // 0-4, 3-7, 7-11), mostly vertical block pairs, so the arcs stay
  // in the gaps between beds and never cross a face. Starflowers
  // hold the two top corners ripe for their Festival x2 tags, the
  // moonmelons and order/basket story stay, and bed 11 carries a
  // low lettuce sprout clear of the can.
  plantAt(state, 0, 'star', 5, 1);
  plantAt(state, 1, 'melon', 6, 1);
  plantAt(state, 2, 'pepper', 4, 1);
  plantAt(state, 3, 'star', 5, 2);
  plantAt(state, 4, 'melon', 4, 2);
  plantAt(state, 5, 'pepper', 3, 0);
  plantAt(state, 6, 'lettuce', 3, 2);
  plantAt(state, 7, 'melon', 6, 1);
  plantAt(state, 8, 'pepper', 2, 1);
  plantAt(state, 9, 'lettuce', 2, 3);
  plantAt(state, 10, 'sunbean', 1, 1);
  plantAt(state, 11, 'lettuce', 1, 2);
  view.pourBed = 10;
  view.pourT = 0.5;
  popupXY(view, 485, 204, '+76', '#ffd94d');
}

export function stageEnd(state, view) {
  state.day = 28;
  state.coins = 638;
  state.finalCoins = 638;
  state.over = true;
  state.energy = 0;
  state.can = 2;
  state.barrel = 4;
  state.seeds = { sunbean: 0, lettuce: 1, pepper: 0, melon: 0, star: 1 };
  state.orderIndex = 4;
  state.orderProgress = 0;
  state.orderDone = [0, 1, 2, 3];
  state.totalHarvests = 41;
  state.pairsMade = 18;
  setBasket(state, {});
  plantAt(state, 0, 'star', 5, 1);
  plantAt(state, 1, 'sunbean', 2, 1);
  plantAt(state, 2, 'lettuce', 2, 2);
  plantAt(state, 3, 'melon', 4, 1);
  plantAt(state, 4, 'pepper', 4, 1);
  plantAt(state, 5, 'sunbean', 1, 1);
  plantAt(state, 6, 'star', 3, 1);
  plantAt(state, 7, 'lettuce', 3, 2);
  plantAt(state, 8, 'melon', 2, 1);
  plantAt(state, 9, 'pepper', 2, 0);
  plantAt(state, 10, 'sunbean', 0, 1);
  plantAt(state, 11, 'star', 5, 1);
  view.pourBed = -1;
  view.pourT = 0;
}

export function stageShot(name, state, view) {
  if (name === 'cover') stageCover(state, view);
  else if (name === 'rain') stageRain(state, view);
  else if (name === 'festival') stageFestival(state, view);
  else if (name === 'end') stageEnd(state, view);
  else return false;
  return true;
}
