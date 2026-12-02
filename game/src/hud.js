// DOM HUD: season calendar strip, seed panel, harvest basket, market
// order card, gauges and the day-end / season-end cards. One job: HUD.

import { CROPS, CROP_ORDER, ORDERS, RAIN_DAYS, SEASON_DAYS, STAGE_NAMES, WEEKS, bonusMultOn, gradeOf, priceOn, stageOf, weekInfo } from './crops.js';
import { BARREL_CAP, CAN_CAPACITY, DAY_ENERGY, basketValue, currentOrder } from './garden.js';

const $ = (id) => document.getElementById(id);

// Chibi crop avatars: the same round faces the beds wear, so the seed
// cards and the garden read as one cast. Faces share one ink + blush.
const FACE = '<circle cx="9.6" cy="13.4" r="1.15" fill="#2b3e20"/><circle cx="14.4" cy="13.4" r="1.15" fill="#2b3e20"/><path d="M10.6 15.6c.9 1 1.9 1 2.8 0" stroke="#2b3e20" stroke-width="1.1" fill="none" stroke-linecap="round"/><ellipse cx="7.4" cy="15.2" rx="1.5" ry="1" fill="#f68c8c" opacity=".55"/><ellipse cx="16.6" cy="15.2" rx="1.5" ry="1" fill="#f68c8c" opacity=".55"/>';
const CROP_ICONS = {
  sunbean: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1.5 2 4 2.4 6 1.2C17.4 7 15.4 8.4 12.6 8.2c-2.8-.2-4.6-1.8-4.9-4.4C9.6 4.6 11 4.2 12 3Z" fill="#6cb84a"/><ellipse cx="12" cy="14.6" rx="5.4" ry="7" fill="#8fd14f"/><ellipse cx="12" cy="11" rx="2.6" ry="2.4" fill="#6cb84a" opacity=".7"/><ellipse cx="12" cy="17.6" rx="2.6" ry="2.4" fill="#6cb84a" opacity=".7"/>${FACE}</svg>`,
  lettuce: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.4" cy="10" r="3.4" fill="#7fb85e"/><circle cx="17.6" cy="10" r="3.4" fill="#7fb85e"/><circle cx="12" cy="6.4" r="3.6" fill="#a8d08d"/><circle cx="6.8" cy="16.4" r="3.4" fill="#a8d08d"/><circle cx="17.2" cy="16.4" r="3.4" fill="#a8d08d"/><circle cx="12" cy="13" r="6.4" fill="#cdeab2"/>${FACE}</svg>`,
  pepper: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c.6-1.4 1.8-2.2 3.2-2.4-.2 1.4-.9 2.6-2 3.4Z" fill="#3e7d3a"/><path d="M7.2 6.4c1.6-1 8-1 9.6 0 1.6 1.2 2.4 4 2 7-.5 3.8-2.8 6.6-6.8 6.6S5.7 17.2 5.2 13.4c-.4-3 .4-5.8 2-7Z" fill="#e2483d"/><ellipse cx="9" cy="11" rx="1.5" ry="3.4" fill="#fff" opacity=".45"/><path d="M8 6.6c2.6-1.4 5.4-1.4 8 0-.8 1.2-2.4 1.8-4 1.8S8.8 7.8 8 6.6Z" fill="#3e7d3a"/>${FACE}</svg>`,
  melon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4c.4-1.6 1.6-2.8 3.4-3.2-.2 1.8-1 3.2-2.4 4Z" fill="#5d815f"/><circle cx="12" cy="13.6" r="7.6" fill="#3b4a8f"/><path d="M7.6 8.2c-1.4 3.4-1.4 7.4 0 10.8M16.4 8.2c1.4 3.4 1.4 7.4 0 10.8" stroke="#a0b4f0" stroke-width="1.3" fill="none" opacity=".6"/><path d="M8.6 9.6c.8-.9 2-1.2 3.1-.9-.9.2-1.7.9-2 1.8-.3-.4-.7-.7-1.1-.9Z" fill="#f7e7a0"/>${FACE}</svg>`,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#f5b921"><circle cx="12" cy="5.6" r="3.4"/><circle cx="18.2" cy="10.2" r="3.4"/><circle cx="15.8" cy="17.4" r="3.4"/><circle cx="8.2" cy="17.4" r="3.4"/><circle cx="5.8" cy="10.2" r="3.4"/></g><circle cx="12" cy="12.4" r="4.4" fill="#e07b2a"/>${FACE}</svg>`,
};

export function cropIcon(cropId) {
  return CROP_ICONS[cropId];
}

export function buildCalendar() {
  const strip = $('calendar');
  strip.innerHTML = '';
  const shortName = { sunbean: 'Sunbean', pepper: 'Pepper', melon: 'Moonmelon', star: 'Starflower' };
  for (const week of WEEKS) {
    const group = document.createElement('div');
    group.className = 'week-group';
    const label = document.createElement('div');
    label.className = 'week-label';
    label.innerHTML = `<span>${week.name}</span><span class="week-bonus">${shortName[week.bonusCrop]} x${week.mult}</span>`;
    group.appendChild(label);
    const cells = document.createElement('div');
    cells.className = 'week-cells';
    for (let d = (week.n - 1) * 7 + 1; d <= week.n * 7; d++) {
      const cell = document.createElement('div');
      cell.className = 'day-cell';
      cell.id = `day-cell-${d}`;
      cell.innerHTML = `<span class="sun-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></g><circle cx="12" cy="12" r="4" fill="currentColor"/></svg></span><span class="day-num">${d}</span>${RAIN_DAYS.includes(d) ? '<span class="rain-dot" title="Rain forecast"></span>' : ''}`;
      cells.appendChild(cell);
    }
    group.appendChild(cells);
    strip.appendChild(group);
  }
}

export function buildSeedPanel(onSelect, onBuy) {
  const panel = $('seed-list');
  panel.innerHTML = '';
  CROP_ORDER.forEach((id, idx) => {
    const crop = CROPS[id];
    const card = document.createElement('div');
    card.className = 'seed-card';
    card.id = `seed-${id}`;
    card.style.setProperty('--crop', crop.hue);
    card.innerHTML = `
      <div class="seed-icon">${CROP_ICONS[id]}</div>
      <div class="seed-main">
        <div class="seed-name">${crop.name} <span class="seed-key">${idx + 1}</span></div>
        <div class="seed-meta">${crop.days}d · sells <span class="seed-price"></span></div>
        <div class="seed-tag"></div>
      </div>
      <div class="seed-side">
        <div class="seed-count" title="Seeds in hand">x0</div>
        <button class="buy-btn" type="button">Buy ${crop.cost}</button>
      </div>`;
    card.addEventListener('click', (e) => {
      if (e.target.closest('.buy-btn')) return;
      onSelect(id);
    });
    card.querySelector('.buy-btn').addEventListener('click', () => onBuy(id));
    panel.appendChild(card);
  });
}

export function buildBasket() {
  const list = $('basket-list');
  list.innerHTML = '';
  for (const id of CROP_ORDER) {
    const row = document.createElement('div');
    row.className = 'basket-row';
    row.id = `basket-${id}`;
    row.style.setProperty('--crop', CROPS[id].hue);
    row.innerHTML = `<span class="basket-icon">${CROP_ICONS[id]}</span><span class="basket-name">${CROPS[id].name}</span><span class="basket-count">0</span>`;
    list.appendChild(row);
  }
}

function pips(el, total, filled, cls) {
  el.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const pip = document.createElement('span');
    pip.className = `pip ${cls}${i < filled ? ' on' : ''}`;
    el.appendChild(pip);
  }
}

export function renderHud(state, ui) {
  const week = weekInfo(state.day);
  $('day-label').textContent = `Day ${state.day} of ${SEASON_DAYS}`;
  $('week-label').textContent = week.name;
  $('coins').textContent = String(state.coins);
  $('goal-label').textContent = `Goal 600 · Grade ${gradeOf(state.coins)} pace`;

  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = $(`day-cell-${d}`);
    if (!cell) continue;
    cell.classList.toggle('past', d < state.day || state.over);
    cell.classList.toggle('today', d === state.day && !state.over);
  }

  for (const id of CROP_ORDER) {
    const card = $(`seed-${id}`);
    const crop = CROPS[id];
    card.querySelector('.seed-count').textContent = `x${state.seeds[id]}`;
    card.querySelector('.seed-price').textContent = `${priceOn(state.day, id)}`;
    const mult = bonusMultOn(state.day, id);
    const tag = card.querySelector('.seed-tag');
    const shortTag = {
      sunbean: 'Fast · moist',
      lettuce: 'Loves wet soil',
      pepper: 'Loves dry soil',
      melon: 'Slow · rich',
      star: 'Boosts pairs',
    };
    tag.textContent = mult > 1 ? `${week.name.replace(' Week', '')} x${mult}` : shortTag[id];
    tag.classList.toggle('hot', mult > 1);
    card.classList.toggle('selected', ui.tool === 'seed' && ui.selectedSeed === id);
    card.classList.toggle('empty', state.seeds[id] <= 0);
    card.querySelector('.buy-btn').disabled = state.coins < crop.cost;
    const row = $(`basket-${id}`);
    row.querySelector('.basket-count').textContent = String(state.basket[id]);
    row.classList.toggle('has', state.basket[id] > 0);
  }
  $('basket-value').textContent = `Sells tonight: ${basketValue(state)} coins`;

  const order = currentOrder(state);
  const orderCard = $('order-card');
  if (order) {
    // Preview the next order in the rotation so players can plant
    // ahead — the order chain depth reads at a glance.
    const next = ORDERS[state.orderIndex + 1];
    const nextLine = next ? `<div class="order-next">Next: ${next.text} · +${next.bonus}</div>` : '';
    orderCard.innerHTML = `
      <div class="order-title">Market order</div>
      <div class="order-text">${order.text}</div>
      <div class="order-progress"><span style="--crop:${CROPS[order.crop].fruit}">${CROP_ICONS[order.crop]}</span> ${Math.min(state.orderProgress, order.need)}/${order.need} ${CROPS[order.crop].name}s</div>
      <div class="order-bonus">Bonus +${order.bonus} coins</div>${nextLine}`;
  } else {
    orderCard.innerHTML = '<div class="order-title">Market order</div><div class="order-text">All orders complete. Grow for coins!</div>';
  }

  pips($('energy-pips'), DAY_ENERGY, state.energy, 'energy');
  pips($('can-pips'), CAN_CAPACITY, state.can, 'water');
  $('barrel-fill').style.width = `${(state.barrel / BARREL_CAP) * 100}%`;
  $('barrel-label').textContent = `Rain barrel ${state.barrel}/${BARREL_CAP}`;
  $('refill-btn').disabled = state.can >= CAN_CAPACITY || state.barrel < 2 || state.energy < 2;

  // Tomorrow's forecast under the barrel: makes the water-carries-over
  // depth legible — plan tonight's pours around tonight's drying.
  const forecast = document.querySelector('#barrel-wrap .panel-note');
  if (forecast) {
    forecast.textContent = state.over || state.day >= SEASON_DAYS
      ? 'Season complete.'
      : RAIN_DAYS.includes(state.day + 1)
        ? 'Tomorrow: RAIN — every bed +1 soil, can refills free.'
        : 'Tomorrow: dry — soil dries -1 tonight. Bed drops show moisture.';
  }

  $('tool-water').classList.toggle('selected', ui.tool === 'water');
  $('tool-harvest').classList.toggle('selected', ui.tool === 'harvest');
  $('hint').textContent = ui.hint;
  const banner = $('banner');
  banner.textContent = state.banner;
  banner.classList.toggle('show', Boolean(state.banner));
  $('end-day-btn').disabled = state.over || ui.busy;
}

export function bedTooltip(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const moisture = ['Dry', 'Damp', 'Wet', 'Soggy'][bed.moisture];
  if (bed.weed) return `Bed ${bedIndex + 1}: weed! Click to pull (1 energy). Soil ${moisture.toLowerCase()}.`;
  if (!bed.crop) return `Bed ${bedIndex + 1}: empty · soil ${moisture.toLowerCase()}. Click to plant the selected seed.`;
  const crop = CROPS[bed.crop];
  const stage = STAGE_NAMES[stageOf(bed.crop, bed.growth)];
  const mood = bed.growth >= crop.days ? 'ripe — click to harvest' : '';
  return `Bed ${bedIndex + 1}: ${crop.name} · ${stage} (${bed.growth}/${crop.days}) · soil ${moisture.toLowerCase()}${mood ? ` · ${mood}` : ''}`;
}

export function showDaySummary(summary, state, onContinue) {
  const card = $('summary-card');
  const salesLines = summary.sales.length
    ? summary.sales.map((s) => `<div class="sum-line"><span>${s.n} x ${CROPS[s.cropId].name} @ ${s.each}</span><b>+${s.total}</b></div>`).join('')
    : '<div class="sum-line"><span>No harvest sold today</span><b>+0</b></div>';
  const orderLine = summary.orderResult
    ? summary.orderResult.ok
      ? `<div class="sum-line good"><span>Order delivered: ${summary.orderResult.text}</span><b>+${summary.orderResult.bonus}</b></div>`
      : `<div class="sum-line bad"><span>Order missed: ${summary.orderResult.text}</span><b>+0</b></div>`
    : '';
  card.innerHTML = `
    <h2>Day ${summary.finishedDay} done</h2>
    ${salesLines}
    ${orderLine}
    <div class="sum-line"><span>${summary.grew.length} beds grew · ${summary.pairs} pair${summary.pairs === 1 ? '' : 's'} boosted growth</span></div>
    <div class="sum-total">Coins: ${state.coins}</div>
    <button id="summary-next" type="button">${summary.over ? 'See season result' : `Start Day ${state.day}`}</button>`;
  card.classList.add('show');
  $('summary-next').addEventListener('click', () => {
    card.classList.remove('show');
    onContinue();
  });
}

export function showSeasonEnd(state, onRestart) {
  const card = $('end-card');
  const grade = gradeOf(state.finalCoins);
  card.innerHTML = `
    <div class="end-kicker">Season complete</div>
    <h2>FINAL ${state.finalCoins} coins</h2>
    <div class="end-grade">Grade ${grade}</div>
    <div class="end-stats">
      <div><b>${state.totalHarvests}</b><span>harvests</span></div>
      <div><b>${state.pairsMade}</b><span>pairs made</span></div>
      <div><b>${state.orderDone.length}/4</b><span>orders</span></div>
    </div>
    <p>${grade === 'S' ? 'A legendary season — every bucket counted.' : grade === 'A' ? 'A fine season. One more push for S?' : 'The garden rests. Plant earlier, pair more, chase S.'}</p>
    <button id="end-restart" type="button">Play again (R)</button>`;
  card.classList.add('show');
  $('end-restart').addEventListener('click', () => {
    card.classList.remove('show');
    onRestart();
  });
}
