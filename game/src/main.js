// Boot, state machine and the day loop: title attract, play, dusk,
// sales summary, season end. One job: wire rules, render, HUD and input.

import { CROP_ORDER, CROPS, isRipe } from './crops.js';
import { bedCenter, buySeed, createSeason, endDay, harvestBed, plantSeed, pourWater, pullWeed, refillCan } from './garden.js';
import { bedTooltip, buildBasket, buildCalendar, buildSeedPanel, renderHud, showDaySummary, showSeasonEnd } from './hud.js';
import { attachInput } from './input.js';
import { CANVAS_H, CANVAS_W, drawScene } from './render.js';
import { GardenAudio } from './audio.js';
import { stageCover, stageShot } from './shots.js';

const canvas = document.getElementById('garden');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');
const titleCard = document.getElementById('title-card');
const audio = new GardenAudio();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed')) || 20261202;
const shotName = params.get('shot');

let state = createSeason(seedParam);
let mode = 'title';
let harvestCombo = 0;

const ui = {
  tool: 'seed',
  selectedSeed: 'sunbean',
  hint: 'Pick a seed, then click an empty bed to plant.',
  busy: false,
};

const view = {
  time: 0,
  hoverBed: -1,
  pourBed: -1,
  pourT: 0,
  pourStart: -10,
  particles: [],
  popups: [],
  dusk: 0,
  duskTarget: 0,
};

function refresh() {
  renderHud(state, ui);
  const status = document.getElementById('status');
  status.textContent = `Day ${state.day}, ${state.coins} coins, ${state.energy} energy, can ${state.can} of 6.`;
}

function setHint(text) {
  ui.hint = text;
  refresh();
}

function defaultHint() {
  if (ui.tool === 'water') return 'Click a bed to pour (+1 moisture). Peppers hate soggy soil, lettuce loves it wet.';
  if (ui.tool === 'harvest') return 'Click a RIPE crop to harvest it into the basket. It sells tonight.';
  return `Click an empty bed to plant ${CROPS[ui.selectedSeed].name} (1 energy). Keys 1-5 pick seeds, W waters.`;
}

function burst(x, y, color, n, kind, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.3 + Math.random() * 0.7) * speed;
    view.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - speed * 0.5,
      life: 0.9,
      color,
      size: kind === 'spark' ? 5 : 3,
      kind: kind || 'dot',
      tx: null, ty: null,
    });
  }
}

function flyToBasket(x, y, color) {
  view.particles.push({
    x, y, vx: 0, vy: 0, life: 1, color, size: 9, kind: 'fruit', tx: CANVAS_W - 24, ty: 26,
  });
}

function popup(x, y, text, color) {
  view.popups.push({ x, y, text, color: color || '#ffd94d', life: 1.1 });
}

function denied(why) {
  audio.denied();
  setHint(why);
}

function startSeason() {
  state = createSeason(seedParam);
  mode = 'play';
  harvestCombo = 0;
  view.particles = [];
  view.popups = [];
  view.dusk = 0;
  view.duskTarget = 0;
  view.pourBed = -1;
  titleCard.classList.remove('show');
  document.getElementById('summary-card').classList.remove('show');
  document.getElementById('end-card').classList.remove('show');
  ui.tool = 'seed';
  ui.selectedSeed = 'sunbean';
  ui.busy = false;
  audio.click();
  setHint('Day 1: plant Sunbeans and Lettuce, pour water, then End Day. Rain is forecast on Day 3.');
  refresh();
}

function doPlant(bedIndex) {
  const result = plantSeed(state, bedIndex, ui.selectedSeed);
  if (!result.ok) return denied(result.why);
  const c = bedCenter(bedIndex);
  burst(c.x, c.y + 18, '#8a5a33', 8, 'dot', 60);
  audio.plant();
  setHint(`${CROPS[ui.selectedSeed].name} planted. ${CROPS[ui.selectedSeed].blurb}`);
  refresh();
}

function doPour(bedIndex) {
  const result = pourWater(state, bedIndex);
  if (!result.ok) return denied(result.why);
  view.pourBed = bedIndex;
  view.pourStart = view.time;
  const c = bedCenter(bedIndex);
  burst(c.x, c.y + 10, '#4aa3d8', 10, 'dot', 80);
  audio.pour();
  const bed = state.beds[bedIndex];
  const mood = bed.crop ? '' : ' Soil is ready for seeds.';
  setHint(`Poured. Soil moisture ${result.moisture}/3.${mood}`);
  refresh();
}

function doHarvest(bedIndex) {
  const result = harvestBed(state, bedIndex);
  if (!result.ok) return denied(result.why);
  harvestCombo += 1;
  const c = bedCenter(bedIndex);
  flyToBasket(c.x, c.y - 20, CROPS[result.cropId].fruit);
  burst(c.x, c.y - 16, '#ffd94d', 6, 'spark', 50);
  popup(c.x, c.y - 40, `+${result.value}`);
  audio.harvest(harvestCombo);
  setHint(`${CROPS[result.cropId].name} in the basket — sells tonight for ${result.value}.`);
  refresh();
}

function doPullWeed(bedIndex) {
  const result = pullWeed(state, bedIndex);
  if (!result.ok) return denied(result.why);
  const c = bedCenter(bedIndex);
  burst(c.x + 50, c.y + 20, '#6b7a5e', 8, 'dot', 70);
  audio.weed();
  setHint('Weed pulled. Growth unblocked.');
  refresh();
}

function onBed(bedIndex) {
  if (mode !== 'play' || ui.busy || state.over) return;
  const bed = state.beds[bedIndex];
  if (bed.weed) return doPullWeed(bedIndex);
  if (bed.crop && isRipe(bed.crop, bed.growth)) return doHarvest(bedIndex);
  if (ui.tool === 'water') return doPour(bedIndex);
  if (ui.tool === 'harvest') return denied(bed.crop ? 'Not ripe yet — watch the gold pips fill.' : 'Nothing to harvest here.');
  if (!bed.crop) return doPlant(bedIndex);
  setHint('That bed is growing. Pour water with W, or plant in an empty bed.');
}

function onEndDay() {
  if (mode !== 'play' || ui.busy || state.over) return;
  ui.busy = true;
  audio.dusk();
  audio.stopRain();
  view.duskTarget = 1;
  refresh();
  setTimeout(() => {
    const summary = endDay(state);
    harvestCombo = 0;
    for (const i of summary.grew) {
      const c = bedCenter(i);
      burst(c.x, c.y - 24, '#b7e28a', 5, 'spark', 40);
    }
    if (summary.salesTotal > 0 || (summary.orderResult && summary.orderResult.ok)) audio.coins();
    showDaySummary(summary, state, () => {
      view.duskTarget = 0;
      ui.busy = false;
      if (state.over) {
        mode = 'over';
        showSeasonEnd(state, startSeason);
      } else if (state.raining) {
        audio.startRain();
        setHint('Rainy morning: soil is wetter, the barrel filled, and your can is full — free.');
      } else {
        setHint(defaultHint());
      }
      refresh();
    });
    refresh();
  }, 850);
}

function selectSeed(cropId) {
  ui.selectedSeed = cropId;
  ui.tool = 'seed';
  audio.click();
  setHint(defaultHint());
  refresh();
}

function selectTool(tool) {
  ui.tool = tool;
  audio.click();
  setHint(defaultHint());
  refresh();
}

function updateParticles(dt) {
  // Screenshot scenes hold their staged popups and particles still.
  if (shotName) return;
  for (const p of view.particles) {
    p.life -= dt * 1.1;
    if (p.kind === 'fruit' && p.tx !== null) {
      p.x += (p.tx - p.x) * Math.min(1, dt * 5);
      p.y += (p.ty - p.y) * Math.min(1, dt * 5);
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
    }
  }
  view.particles = view.particles.filter((p) => p.life > 0);
  for (const p of view.popups) {
    p.life -= dt * 0.55;
    p.y -= dt * 22;
  }
  view.popups = view.popups.filter((p) => p.life > 0);
}

function frame(nowMs) {
  view.time = nowMs / 1000;
  const dt = Math.min(0.05, view.time - (frame.last || view.time));
  frame.last = view.time;
  view.dusk += (view.duskTarget - view.dusk) * Math.min(1, dt * 4);
  if (mode === 'title') {
    // Attract loop: the can pours over a different bed every two seconds.
    view.pourBed = [4, 1, 6, 9][Math.floor(view.time / 2) % 4];
    view.pourT = 0.5;
  } else if (view.pourBed >= 0 && !shotName) {
    view.pourT = (view.time - view.pourStart) / 0.65;
    if (view.pourT >= 1) {
      view.pourBed = -1;
      view.pourT = 0;
    }
  }
  updateParticles(dt);
  drawScene(ctx, state, view);
  requestAnimationFrame(frame);
}

function snapshot() {
  return {
    mode,
    day: state.day,
    coins: state.coins,
    energy: state.energy,
    can: state.can,
    barrel: state.barrel,
    seeds: { ...state.seeds },
    basket: { ...state.basket },
    beds: state.beds.map((b) => ({ crop: b.crop, growth: b.growth, moisture: b.moisture, weed: b.weed })),
    over: state.over,
  };
}

function bedCenterPage(i) {
  const rect = canvas.getBoundingClientRect();
  const c = bedCenter(i);
  return {
    x: rect.left + (c.x / CANVAS_W) * rect.width,
    y: rect.top + (c.y / CANVAS_H) * rect.height,
  };
}

function boot() {
  buildCalendar();
  buildBasket();
  buildSeedPanel(selectSeed, (cropId) => {
    if (mode !== 'play') return;
    const result = buySeed(state, cropId);
    if (!result.ok) return denied(result.why);
    audio.click();
    selectSeed(cropId);
    setHint(`Bought a ${CROPS[cropId].name} seed for ${CROPS[cropId].cost} coins.`);
    refresh();
  });
  attachInput(canvas, tooltip, {
    onHover: (bed) => {
      view.hoverBed = bed;
    },
    tooltipText: (bed) => bedTooltip(state, bed),
    onBed,
    onSeedKey: (idx) => {
      if (mode === 'play') selectSeed(CROP_ORDER[idx]);
    },
    onTool: (tool) => {
      if (mode === 'play') selectTool(tool);
    },
    onEndDay,
    onRestart: () => {
      if (mode === 'play' || mode === 'over') startSeason();
    },
    onMute: () => {
      const muted = audio.toggleMute();
      document.getElementById('mute-btn').textContent = muted ? 'Sound: off (M)' : 'Sound: on (M)';
      if (!muted && state.raining && mode === 'play') audio.startRain();
    },
    onConfirm: () => {
      if (mode === 'title') startSeason();
    },
  });
  canvas.addEventListener('click', (event) => {
    // Clicking the big can selects the water tool.
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((event.clientY - rect.top) / rect.height) * CANVAS_H;
    if (mode === 'play' && x > 590 && y > 340) selectTool('water');
  });
  document.getElementById('start-btn').addEventListener('click', startSeason);
  document.getElementById('end-day-btn').addEventListener('click', onEndDay);
  document.getElementById('tool-water').addEventListener('click', () => selectTool('water'));
  document.getElementById('tool-harvest').addEventListener('click', () => selectTool('harvest'));
  document.getElementById('refill-btn').addEventListener('click', () => {
    if (mode !== 'play' || ui.busy) return;
    const result = refillCan(state);
    if (!result.ok) return denied(result.why);
    audio.pour();
    setHint('Can refilled at the rain barrel (−2 energy, −2 barrel).');
    refresh();
  });
  document.getElementById('mute-btn').addEventListener('click', () => {
    const muted = audio.toggleMute();
    document.getElementById('mute-btn').textContent = muted ? 'Sound: off (M)' : 'Sound: on (M)';
  });

  if (shotName && stageShot(shotName, state, view)) {
    mode = 'shot';
    titleCard.classList.remove('show');
    if (shotName === 'end') showSeasonEnd(state, () => {});
    refresh();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.__shotReady = true;
      });
    });
  } else {
    // Title attract: a living garden behind the title card.
    stageCover(state, view);
    state.banner = '';
    mode = 'title';
    titleCard.classList.add('show');
    refresh();
  }
  window.__game = { snapshot, bedCenterPage, startSeason, onEndDay };
  requestAnimationFrame(frame);
}

boot();
