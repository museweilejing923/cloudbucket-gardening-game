// Canvas rendering: sky, beds, plants at every stage, the watering can
// in hand, rain, pair-links, particles and popups. One job: draw it all.

import { CROPS, bonusMultOn, isRipe, moodOf, stageOf } from './crops.js';
import { BED_COUNT, activePairs, bedCenter, bedRect } from './garden.js';

export const CANVAS_W = 778;
export const CANVAS_H = 512;

const SOIL_COLORS = ['#9a6b3f', '#6b4226', '#4e2e1a', '#3d2417'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,60,25,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len - 3, 0);
  ctx.stroke();
  ctx.restore();
}

function star5(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function sparkle(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x, y - s);
  ctx.lineTo(x, y + s);
  ctx.stroke();
  ctx.restore();
}

export function drawSky(ctx, state, view) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#fdf3d8');
  grad.addColorStop(0.35, '#f7d9a8');
  grad.addColorStop(1, '#eec98f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun with a soft halo, top-left.
  ctx.fillStyle = 'rgba(255,214,90,0.35)';
  ctx.beginPath();
  ctx.arc(56, 34, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(56, 34, 17, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,252,244,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((view.time * 6 + i * 280) % (CANVAS_W + 160)) - 80;
    const cy = 20 + i * 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and a fence behind the beds.
  ctx.fillStyle = '#cfe3a8';
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.quadraticCurveTo(180, 30, 380, 58);
  ctx.quadraticCurveTo(560, 82, CANVAS_W, 52);
  ctx.lineTo(CANVAS_W, 70);
  ctx.lineTo(0, 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9744f';
  for (let x = 6; x < CANVAS_W; x += 26) ctx.fillRect(x, 56, 5, 14);
  ctx.fillRect(0, 60, CANVAS_W, 3);
  // Ground strip under the beds.
  ctx.fillStyle = '#d9b878';
  ctx.fillRect(0, 470, CANVAS_W, CANVAS_H - 470);
  ctx.fillStyle = '#c9a65e';
  for (let x = 10; x < CANVAS_W; x += 34) ctx.fillRect(x, 482 + (x % 3) * 6, 16, 3);
}

export function drawSoil(ctx, rect, bed) {
  const x = rect.x + 7;
  const y = rect.y + 7;
  const w = rect.w - 14;
  const h = rect.h - 14;
  ctx.fillStyle = SOIL_COLORS[bed.moisture];
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let r = 0; r < 3; r++) {
    const ry = y + 22 + r * 34;
    ctx.beginPath();
    ctx.moveTo(x + 8, ry);
    ctx.lineTo(x + w - 8, ry);
    ctx.stroke();
  }
  if (bed.moisture === 0) {
    // Dry cracked earth.
    ctx.strokeStyle = 'rgba(60,35,15,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const cx = x + 24 + i * 38;
      ctx.beginPath();
      ctx.moveTo(cx, y + 14);
      ctx.lineTo(cx + 8, y + 34);
      ctx.lineTo(cx + 2, y + 52);
      ctx.stroke();
    }
  }
  if (bed.moisture === 3) {
    // Soggy glisten.
    ctx.fillStyle = 'rgba(190,225,255,0.5)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(x + 22 + i * 26, y + 18 + (i % 3) * 32, 7, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawBedFrame(ctx, rect, hovered, ripePulse) {
  ctx.fillStyle = '#b56545';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,20,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rect.x + 4, rect.y + 6);
  ctx.lineTo(rect.x + rect.w - 4, rect.y + 6);
  ctx.moveTo(rect.x + 4, rect.y + rect.h - 6);
  ctx.lineTo(rect.x + rect.w - 4, rect.y + rect.h - 6);
  ctx.stroke();
  ctx.fillStyle = '#8a4a2e';
  for (const [px, py] of [[rect.x + 3, rect.y + 3], [rect.x + rect.w - 11, rect.y + 3], [rect.x + 3, rect.y + rect.h - 11], [rect.x + rect.w - 11, rect.y + rect.h - 11]]) {
    ctx.fillRect(px, py, 8, 8);
  }
  if (ripePulse) {
    ctx.strokeStyle = 'rgba(245,185,33,0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 14);
    ctx.stroke();
  }
  if (hovered) {
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 14);
    ctx.stroke();
  }
}

function drawSeedMound(ctx, cx, base) {
  ctx.fillStyle = '#7c4f2a';
  ctx.beginPath();
  ctx.ellipse(cx, base, 26, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f3e2b3';
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, base - 6, 4, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSprout(ctx, cx, base, color) {
  ctx.strokeStyle = '#3e7d3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + 2, base - 14, cx, base - 24);
  ctx.stroke();
  leaf(ctx, cx, base - 22, 20, -0.5, color);
  leaf(ctx, cx, base - 22, 20, Math.PI + 0.5, color);
}

function drawBush(ctx, cx, base, color, droop) {
  const angles = [-2.6, -2.0, -1.35, -0.7, -0.15];
  angles.forEach((a, i) => {
    const len = 22 + (i % 3) * 5;
    leaf(ctx, cx + (i - 2) * 7, base - 4, len, a + (droop ? 0.55 : 0), color);
  });
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, base - 14, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSunbean(ctx, cx, base, stage, ripe, time) {
  // Vine pole.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 16, base + 4);
  ctx.lineTo(cx + 16, base - 50);
  ctx.stroke();
  ctx.strokeStyle = '#57a639';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.bezierCurveTo(cx - 14, base - 20, cx + 28, base - 30, cx + 14, base - 46);
  ctx.stroke();
  leaf(ctx, cx - 6, base - 24, 20, -2.4, '#57a639');
  leaf(ctx, cx + 10, base - 38, 20, -0.6, '#6cb84a');
  if (stage >= 3) {
    ctx.fillStyle = '#b7e28a';
    for (const [dx, dy] of [[-14, -30], [18, -44]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, base + dy, 4, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ripe) {
    for (const [dx, dy, rot] of [[-16, -26, 0.5], [2, -40, -0.3], [20, -30, 0.2]]) {
      ctx.save();
      ctx.translate(cx + dx, base + dy);
      ctx.rotate(rot);
      ctx.fillStyle = '#8fd14f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6cb84a';
      ctx.beginPath();
      ctx.ellipse(0, -4, 3.4, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 4, 3.4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    sparkle(ctx, cx - 24, base - 48, 6, 0.7 + Math.sin(time * 5) * 0.3);
  }
}

function drawLettuce(ctx, cx, base, stage, ripe, mood) {
  const wilt = mood === 'thirsty';
  const pale = wilt ? '#c9cf9e' : '#a8d08d';
  const mid = wilt ? '#b3ba85' : '#7fb85e';
  const droop = wilt ? 9 : 0;
  for (let ring = 0; ring < 3; ring++) {
    const r = 30 - ring * 8;
    const n = 6 - ring;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.5;
      ctx.fillStyle = ring === 0 ? pale : mid;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.62, base - 12 + Math.sin(a) * r * 0.3 + droop, r * 0.52, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = ripe ? '#eef7d8' : '#d9edc2';
  ctx.beginPath();
  ctx.ellipse(cx, base - 14 + droop * 0.5, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (stage >= 3) {
    ctx.strokeStyle = '#7fb85e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, base - 16, 9, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
}

function drawPepper(ctx, cx, base, stage, ripe, time) {
  drawBush(ctx, cx, base, '#3e7d3a', false);
  const lanterns = stage >= 3 ? [[-20, -26], [4, -36], [22, -22]] : [];
  for (const [dx, dy] of lanterns) {
    const s = ripe ? 1 : 0.55;
    ctx.fillStyle = ripe ? '#e2483d' : '#d98a4a';
    roundRect(ctx, cx + dx - 8 * s, base + dy - 10 * s, 16 * s, 20 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = '#3e7d3a';
    ctx.fillRect(cx + dx - 3 * s, base + dy - 14 * s, 6 * s, 4 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(cx + dx - 5 * s, base + dy - 6 * s, 3 * s, 10 * s);
  }
  if (ripe) sparkle(ctx, cx + 28, base - 48, 6, 0.7 + Math.cos(time * 5) * 0.3);
}

function drawMelon(ctx, cx, base, stage, ripe, time) {
  leaf(ctx, cx - 18, base - 8, 24, -2.9, '#4c6b4f');
  leaf(ctx, cx + 18, base - 8, 24, -0.2, '#5d815f');
  leaf(ctx, cx, base - 14, 22, -1.5, '#4c6b4f');
  ctx.strokeStyle = '#5d815f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx + 30, base - 26, 7, 0, Math.PI * 1.6);
  ctx.stroke();
  if (stage >= 3) {
    const w = ripe ? 72 : 34;
    const h = ripe ? 54 : 26;
    ctx.fillStyle = '#3b4a8f';
    ctx.beginPath();
    ctx.ellipse(cx, base - h / 2 - 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c386e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, base - h / 2 - 2, w / 4, h / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Crescent mark.
    ctx.fillStyle = '#f7e7a0';
    ctx.beginPath();
    ctx.arc(cx - w * 0.12, base - h / 2 - 4, h * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b4a8f';
    ctx.beginPath();
    ctx.arc(cx - w * 0.12 + h * 0.1, base - h / 2 - 6, h * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d815f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base - h - 2);
    ctx.quadraticCurveTo(cx + 6, base - h - 10, cx + 12, base - h - 8);
    ctx.stroke();
  }
  if (ripe) sparkle(ctx, cx - 34, base - 58, 6, 0.7 + Math.sin(time * 4) * 0.3);
}

function drawStarflower(ctx, cx, base, stage, ripe, time) {
  drawBush(ctx, cx, base, '#7a9e43', false);
  const blooms = stage >= 3 ? [[-20, -34], [0, -46], [20, -32]] : [];
  for (const [dx, dy] of blooms) {
    ctx.strokeStyle = '#5d815f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + dx * 0.4, base - 8);
    ctx.lineTo(cx + dx, base + dy + 8);
    ctx.stroke();
    star5(ctx, cx + dx, base + dy, ripe ? 13 : 7, '#f5b921');
    ctx.fillStyle = '#e07b2a';
    ctx.beginPath();
    ctx.arc(cx + dx, base + dy, ripe ? 3.6 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ripe) sparkle(ctx, cx + 30, base - 54, 6, 0.7 + Math.cos(time * 6) * 0.3);
}

export function drawPlant(ctx, bed, rect, time) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 20;
  if (!bed.crop) return;
  const stage = stageOf(bed.crop, bed.growth);
  const ripe = isRipe(bed.crop, bed.growth);
  const mood = moodOf(bed.crop, bed.moisture);
  // Plants are drawn large so every stage reads at thumbnail size:
  // local plant art is scaled up to fill most of the bed.
  const PLANT_SCALE = 1.85;
  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(PLANT_SCALE, PLANT_SCALE);
  ctx.translate(-cx, -base);
  if (stage === 0) {
    drawSeedMound(ctx, cx, base);
  } else if (stage === 1) {
    drawSprout(ctx, cx, base, CROPS[bed.crop].hue);
  } else if (bed.crop === 'sunbean') {
    drawSunbean(ctx, cx, base, stage, ripe, time);
  } else if (bed.crop === 'lettuce') {
    drawLettuce(ctx, cx, base, stage, ripe, mood);
  } else if (bed.crop === 'pepper') {
    drawPepper(ctx, cx, base, stage, ripe, time);
  } else if (bed.crop === 'melon') {
    drawMelon(ctx, cx, base, stage, ripe, time);
  } else if (bed.crop === 'star') {
    drawStarflower(ctx, cx, base, stage, ripe, time);
  }
  ctx.restore();
  // Growth progress pips under the plant.
  const crop = CROPS[bed.crop];
  for (let i = 0; i < crop.days; i++) {
    ctx.fillStyle = i < bed.growth ? '#f5b921' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(cx - (crop.days - 1) * 6 + i * 12, rect.y + rect.h - 11, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ripe) {
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, rect.x + rect.w - 52, rect.y + 5, 46, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#3d2405';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIPE', rect.x + rect.w - 29, rect.y + 16);
  }
}

export function drawMoodIcon(ctx, bed, rect) {
  if (!bed.crop || isRipe(bed.crop, bed.growth)) return;
  const mood = moodOf(bed.crop, bed.moisture);
  if (mood === 'happy') return;
  const x = rect.x + 18;
  const y = rect.y + 16;
  ctx.fillStyle = 'rgba(255,252,244,0.95)';
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  if (mood === 'thirsty') {
    ctx.fillStyle = '#3b82c4';
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.quadraticCurveTo(x + 5, y + 1, x + 4, y + 3);
    ctx.quadraticCurveTo(x + 3, y + 6, x, y + 6);
    ctx.quadraticCurveTo(x - 3, y + 6, x - 4, y + 3);
    ctx.quadraticCurveTo(x - 5, y + 1, x, y - 6);
    ctx.fill();
    ctx.strokeStyle = '#d23b2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 6);
    ctx.lineTo(x + 6, y - 6);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#3b82c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 2);
    ctx.quadraticCurveTo(x - 3, y - 6, x, y - 2);
    ctx.quadraticCurveTo(x + 3, y + 2, x + 6, y - 2);
    ctx.moveTo(x - 6, y + 3);
    ctx.quadraticCurveTo(x - 3, y - 1, x, y + 3);
    ctx.quadraticCurveTo(x + 3, y + 7, x + 6, y + 3);
    ctx.stroke();
  }
}

export function drawWeed(ctx, rect) {
  const cx = rect.x + rect.w - 30;
  const base = rect.y + rect.h - 20;
  ctx.strokeStyle = '#6b7a5e';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx + i * 6, base - 16 - (2 - Math.abs(i)) * 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#55663f';
  roundRect(ctx, cx - 20, base - 34, 40, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#f3f7e8';
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEED', cx, base - 24);
}

export function drawPairLinks(ctx, state, time) {
  const pairs = activePairs(state);
  for (const [i, j] of pairs) {
    const a = bedCenter(i);
    const b = bedCenter(j);
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 14;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, mx - 24, my - 9, 48, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#3d2405';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAIR +1', mx, my + 3.5);
    ctx.restore();
  }
}

export function drawBarrel(ctx, state) {
  const x = 14;
  const y = 444;
  ctx.fillStyle = '#8a6a42';
  roundRect(ctx, x, y, 52, 50, 7);
  ctx.fill();
  ctx.strokeStyle = '#5e4526';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 13, y + 2);
  ctx.lineTo(x + 13, y + 48);
  ctx.moveTo(x + 39, y + 2);
  ctx.lineTo(x + 39, y + 48);
  ctx.stroke();
  const level = state.barrel / 12;
  ctx.fillStyle = '#4aa3d8';
  ctx.fillRect(x + 4, y + 6 + (1 - level) * 30, 44, 4 + level * 30);
  ctx.fillStyle = '#3d2c14';
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`BARREL ${state.barrel}`, x + 26, y + 60);
}

export function drawCanInHand(ctx, state, view) {
  const pourT = view.pourBed >= 0 ? view.pourT : 0;
  const tilt = -0.55 * Math.sin(Math.min(1, pourT) * Math.PI);
  // Bottom-right corner, low over the ground strip so the beds stay hero.
  const cx = 702;
  const cy = 464;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  // Gloved hand gripping the handle from below-right.
  ctx.fillStyle = '#2f7d5b';
  roundRect(ctx, 26, 6, 52, 34, 14);
  ctx.fill();
  ctx.fillStyle = '#35966c';
  for (let i = 0; i < 3; i++) {
    roundRect(ctx, 30 + i * 13, -4, 10, 20, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#14532d';
  roundRect(ctx, 62, 22, 30, 18, 8);
  ctx.fill();
  // Can body.
  ctx.fillStyle = '#0f766e';
  roundRect(ctx, -52, -34, 92, 66, 14);
  ctx.fill();
  ctx.fillStyle = '#0b5c55';
  roundRect(ctx, -52, 18, 92, 14, 7);
  ctx.fill();
  // Water window showing the level.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, -38, -22, 16, 44, 6);
  ctx.fill();
  ctx.fillStyle = '#4aa3d8';
  const wl = (state.can / 6) * 40;
  ctx.fillRect(-36, 20 - wl, 12, wl);
  // Handle arc.
  ctx.strokeStyle = '#0b5c55';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(-6, -34, 30, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // Spout with rose head, pointing up-left.
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-48, -16);
  ctx.lineTo(-92, -44);
  ctx.stroke();
  ctx.fillStyle = '#0b5c55';
  ctx.save();
  ctx.translate(-96, -47);
  ctx.rotate(-0.6);
  roundRect(ctx, -8, -14, 16, 28, 6);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Droplet stream from the spout tip to the target bed while pouring.
  if (view.pourBed >= 0 && pourT > 0.05 && pourT < 0.95) {
    const target = bedCenter(view.pourBed);
    const sx = cx + (-96 * Math.cos(tilt) - (-47) * Math.sin(tilt));
    const sy = cy + (-96 * Math.sin(tilt) + (-47) * Math.cos(tilt));
    ctx.fillStyle = '#4aa3d8';
    for (let i = 0; i < 13; i++) {
      const t = ((view.time * 2.2 + i / 13) % 1);
      const x = sx + (target.x - sx) * t;
      const y = sy + (target.y - sy) * t * t + Math.sin(t * Math.PI) * -18;
      ctx.beginPath();
      ctx.arc(x, y, 3.6 - t * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(120,190,235,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + 16, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Can gauge: six pips in a pill at the can's shoulder, clear of the beds.
  ctx.fillStyle = 'rgba(255,252,244,0.92)';
  roundRect(ctx, cx - 58, cy - 58, 116, 20, 10);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < state.can ? '#4aa3d8' : 'rgba(90,90,90,0.35)';
    ctx.beginPath();
    ctx.arc(cx - 45 + i * 18, cy - 48, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,60,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

export function drawRain(ctx, state, view) {
  if (!state.raining) return;
  ctx.strokeStyle = 'rgba(70,130,195,0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 95; i++) {
    const x = ((i * 97 + view.time * 260) % (CANVAS_W + 40)) - 20;
    const y = ((i * 61 + view.time * 420) % CANVAS_H);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 14);
  }
  ctx.stroke();
  // Splash rings on the beds.
  ctx.strokeStyle = 'rgba(160,205,240,0.8)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < BED_COUNT; i++) {
    const c = bedCenter(i);
    const r = 5 + ((view.time * 3 + i) % 1) * 9;
    ctx.beginPath();
    ctx.ellipse(c.x + (i % 3 - 1) * 30, c.y + 26, r, r * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    if (p.kind === 'spark') {
      sparkle(ctx, p.x, p.y, p.size, Math.min(1, p.life));
    } else if (p.kind === 'fruit') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  for (const p of popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(61,36,5,0.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color || '#ffd94d';
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
}

export function drawScene(ctx, state, view) {
  drawSky(ctx, state, view);
  for (let i = 0; i < BED_COUNT; i++) {
    const rect = bedRect(i);
    const bed = state.beds[i];
    const ripe = bed.crop && isRipe(bed.crop, bed.growth);
    drawBedFrame(ctx, rect, view.hoverBed === i, ripe && Math.sin(view.time * 4) > -0.2);
    drawSoil(ctx, rect, bed);
    drawPlant(ctx, bed, rect, view.time);
    drawMoodIcon(ctx, bed, rect);
    if (bed.weed) drawWeed(ctx, rect);
    // Season bonus tag on ripe bonus crops.
    if (ripe && bonusMultOn(state.day, bed.crop) > 1) {
      ctx.fillStyle = '#14532d';
      roundRect(ctx, rect.x + 5, rect.y + rect.h - 22, 44, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`x${bonusMultOn(state.day, bed.crop)}`, rect.x + 27, rect.y + rect.h - 11);
    }
  }
  drawPairLinks(ctx, state, view.time);
  drawBarrel(ctx, state);
  drawCanInHand(ctx, state, view);
  drawRain(ctx, state, view);
  drawParticles(ctx, view.particles);
  drawPopups(ctx, view.popups);
  if (view.dusk > 0) {
    ctx.fillStyle = `rgba(24,28,74,${view.dusk * 0.55})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#f7ecc8';
    ctx.beginPath();
    ctx.arc(CANVAS_W - 70, 44 + (1 - view.dusk) * 20, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(24,28,74,${view.dusk * 0.55})`;
    ctx.beginPath();
    ctx.arc(CANVAS_W - 62, 40 + (1 - view.dusk) * 20, 13, 0, Math.PI * 2);
    ctx.fill();
  }
}
