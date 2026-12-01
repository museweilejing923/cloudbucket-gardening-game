// DOM HUD: season calendar strip, seed panel, harvest basket, market
// order card, gauges and the day-end / season-end cards. One job: HUD.

import { CROPS, CROP_ORDER, RAIN_DAYS, SEASON_DAYS, STAGE_NAMES, WEEKS, bonusMultOn, gradeOf, priceOn, stageOf, weekInfo } from './crops.js';
import { BARREL_CAP, CAN_CAPACITY, DAY_ENERGY, basketValue, currentOrder } from './garden.js';

const $ = (id) => document.getElementById(id);

const CROP_ICONS = {
  sunbean: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 13c-4 0-6-2-6-5 3 0 5 1 6 3 1-2 3-3 6-3 0 3-2 5-6 5Z" fill="currentColor"/></svg>',
  lettuce: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="6" fill="currentColor"/><path d="M5 12c1-4 4-6 7-6 3 0 6 2 7 6-2-2-4-3-7-3s-5 1-7 3Z" fill="currentColor" opacity=".65"/></svg>',
  pepper: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="8" width="10" height="12" rx="4" fill="currentColor"/><path d="M10 8c0-2 1-3 2-4 1 1 2 2 2 4Z" fill="currentColor" opacity=".65"/></svg>',
  melon: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="14" rx="8" ry="6" fill="currentColor"/><path d="M9 9c1 2 1 4 0 6M15 9c-1 2-1 4 0 6" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.2 5.4L20 9l-4.2 3.8L17 18l-5-3-5 3 1.2-5.2L4 9l5.8-.6Z" fill="currentColor"/></svg>',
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
      cell.innerHTML = `<span class="day-num">${d}</span>${RAIN_DAYS.includes(d) ? '<span class="rain-dot" title="Rain forecast"></span>' : ''}`;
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
      sunbean: 'Fast · moist soil',
      lettuce: 'Loves wet soil',
      pepper: 'Loves dry soil',
      melon: 'Slow · big payoff',
      star: 'Boosts all pairs',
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
    orderCard.innerHTML = `
      <div class="order-title">Market order</div>
      <div class="order-text">${order.text}</div>
      <div class="order-progress"><span style="--crop:${CROPS[order.crop].fruit}">${CROP_ICONS[order.crop]}</span> ${Math.min(state.orderProgress, order.need)}/${order.need} ${CROPS[order.crop].name}s</div>
      <div class="order-bonus">Bonus +${order.bonus} coins</div>`;
  } else {
    orderCard.innerHTML = '<div class="order-title">Market order</div><div class="order-text">All orders complete. Grow for coins!</div>';
  }

  pips($('energy-pips'), DAY_ENERGY, state.energy, 'energy');
  pips($('can-pips'), CAN_CAPACITY, state.can, 'water');
  $('barrel-fill').style.width = `${(state.barrel / BARREL_CAP) * 100}%`;
  $('barrel-label').textContent = `Rain barrel ${state.barrel}/${BARREL_CAP}`;
  $('refill-btn').disabled = state.can >= CAN_CAPACITY || state.barrel < 2 || state.energy < 2;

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
