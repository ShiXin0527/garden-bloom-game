// Canvas rendering: every pixel of the garden is drawn here by hand —
// beds, plants at each growth stage, the watering can, the calendar and panels.
// Layout constants are exported so input handling hit-tests the same rectangles.
import { CROPS, CROP_ORDER, growthStageOf, isReadyToHarvest } from './crops.js';
import {
  DAYS_PER_SEASON,
  SEASONS,
  TOTAL_DAYS,
  dayInSeason,
  isSeasonBonus,
  seasonIndexOfDay,
  seasonOfDay,
  sellPriceOf,
} from './calendar.js';
import { basketValue } from './beds.js';
import { bedPosition } from './beds.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// ---- hit-test rectangles (shared with input.js) ----
export const startButtonRect = () => ({ x: 540, y: 478, w: 200, h: 56 });
export const againButtonRect = () => ({ x: 540, y: 500, w: 200, h: 56 });
export const endDayButtonRect = () => ({ x: 952, y: 10, w: 150, h: 36 });
export const soundButtonRect = () => ({ x: 1112, y: 10, w: 52, h: 36 });
export const restartButtonRect = () => ({ x: 1172, y: 10, w: 52, h: 36 });
export const sellButtonRect = () => ({ x: 944, y: 540, w: 312, h: 28 });
export const seedRowRect = (i) => ({ x: 944, y: 282 + i * 38, w: 312, h: 34 });
export const buySeedRect = (i) => ({ x: 1218, y: 285 + i * 38, w: 30, h: 28 });
export const toolRect = (i) => ({ x: 944 + i * 64, y: 586, w: 56, h: 54 });
export const TOOL_IDS = ['can', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

const PANEL_X = 936;
const PANEL_W = 328;

// ---- small drawing helpers ----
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
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- main entry ----
export function drawGame(ctx, state, now) {
  const season = seasonOfDay(Math.min(state.day, TOTAL_DAYS));
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (state.screen === 'title') {
    drawGardenBackdrop(ctx, state, now);
    drawTitleScreen(ctx, state);
    return;
  }
  if (state.screen === 'summary') {
    drawGardenBackdrop(ctx, state, now);
    drawSummaryScreen(ctx, state);
    return;
  }
  drawGardenBackdrop(ctx, state, now);
  drawTopBar(ctx, state);
  drawBeds(ctx, state, now);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state, now);
  drawParticles(ctx, state);
  if (state.tool === 'can' && state.mouseInside) drawWateringCan(ctx, state.mouseX, state.mouseY, now);
}

function drawGardenBackdrop(ctx, state, now) {
  // Lawn behind the beds.
  ctx.fillStyle = '#a5d68f';
  roundRect(ctx, 12, 68, 912, 572, 18);
  ctx.fill();
  // Soft sun and drifting clouds for a living sky.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1180, 40, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const drift = (now / 1000) % 240;
  for (const [cx, cy, s] of [[180, 30, 1], [520, 22, 0.7], [860, 34, 0.85]]) {
    const x = ((cx + drift) % 1300) - 40;
    ctx.beginPath();
    ctx.ellipse(x, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 22 * s, cy + 3, 24 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, '🌱 Garden Bloom', 24, 30, 24, '#2f5d23', '800');
}

function drawTopBar(ctx, state) {
  // Coins.
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 300, 10, 170, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#f5b301';
  ctx.beginPath();
  ctx.arc(322, 28, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '¢', 322, 29, 14, '#7a5200', '800', 'center');
  text(ctx, `${state.coins} coins`, 340, 28, 18, '#5b3a00', '700');

  // Day and season pill.
  const season = seasonOfDay(state.day);
  ctx.fillStyle = season.accent;
  roundRect(ctx, 500, 10, 300, 36, 18);
  ctx.fill();
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS}  ·  ${season.name} ${dayInSeason(state.day)}/${DAYS_PER_SEASON}`, 650, 28, 17, '#ffffff', '700', 'center');

  // Buttons.
  drawButton(ctx, endDayButtonRect(), 'End Day  (N)', '#2f7d32', '#ffffff');
  drawButton(ctx, soundButtonRect(), state.muted ? '🔇' : '🔊', '#ffffff', '#333333');
  drawButton(ctx, restartButtonRect(), '↺', '#ffffff', '#333333');
}

function drawButton(ctx, r, label, bg, fg) {
  ctx.fillStyle = bg;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.h > 40 ? 18 : 15, fg, '700', 'center');
}

function drawBeds(ctx, state, now) {
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    const { x, y, w, h } = bedPosition(i);
    // Soil: darker when wet, lighter when dry.
    const wet = bed.moisture / 100;
    const soil = wet > 0.6 ? '#5d4128' : wet > 0.3 ? '#7a5a38' : '#9c7a52';
    ctx.fillStyle = soil;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    // Furrow lines.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(x + 14, y + (h / 3) * f);
      ctx.lineTo(x + w - 14, y + (h / 3) * f);
      ctx.stroke();
    }
    // Moisture bar along the bottom.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, x + 12, y + h - 18, w - 24, 8, 4);
    ctx.fill();
    ctx.fillStyle = bed.moisture >= 40 ? '#4aa3df' : '#c9a25e';
    roundRect(ctx, x + 12, y + h - 18, (w - 24) * (bed.moisture / 100), 8, 4);
    ctx.fill();

    if (bed.crop) {
      const stage = growthStageOf(bed.crop);
      drawPlant(ctx, x + w / 2, y + h / 2 + 6, bed.crop.type, stage, now);
      if (isReadyToHarvest(bed.crop)) {
        const pulse = 0.75 + 0.25 * Math.sin(now / 250);
        ctx.fillStyle = `rgba(245,179,1,${pulse})`;
        roundRect(ctx, x + w / 2 - 44, y + 8, 88, 22, 11);
        ctx.fill();
        text(ctx, 'READY!', x + w / 2, y + 19, 13, '#5b3a00', '800', 'center');
      } else {
        text(ctx, `${CROPS[bed.crop.type].name} · ${bed.crop.age}/${CROPS[bed.crop.type].days}d`, x + w / 2, y + 18, 12, 'rgba(255,255,255,0.9)', '600', 'center');
      }
    } else {
      text(ctx, 'empty bed', x + w / 2, y + h / 2, 14, 'rgba(255,255,255,0.55)', '600', 'center');
    }
    // Hover outline.
    if (state.hoverBed === i) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 16);
      ctx.stroke();
    }
  }
}

/** Draw one crop at a growth stage. Each crop has its own silhouette and fruit. */
export function drawPlant(ctx, cx, cy, cropId, stage, now) {
  const def = CROPS[cropId];
  if (stage === 0) {
    ctx.fillStyle = '#3a2a18';
    for (const [dx, dy] of [[-14, 6], [0, 10], [14, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = Math.sin(now / 600 + cx) * 0.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  if (stage === 2) ctx.scale(1.25, 1.25); // growing plants read better at a bigger size
  if (stage === 1) {
    leaf(ctx, -6, 8, 26, -0.5, def.leaf);
    leaf(ctx, 6, 8, 26, 0.5, def.leafDark);
    ctx.fillStyle = def.leafDark;
    ctx.fillRect(-2, -2, 4, 12);
  } else if (stage === 2) {
    if (cropId === 'lettuce') {
      ctx.fillStyle = def.leaf;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.leafDark;
      ctx.beginPath();
      ctx.arc(-8, -6, 12, 0, Math.PI * 2);
      ctx.arc(10, -4, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'carrot') {
      leaf(ctx, -10, 0, 34, -0.4, def.leaf);
      leaf(ctx, 0, -4, 38, 0, def.leafDark);
      leaf(ctx, 10, 0, 34, 0.4, def.leaf);
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 14, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'tomato') {
      ctx.strokeStyle = def.leafDark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.quadraticCurveTo(-14, -6, -4, -26);
      ctx.moveTo(0, 16);
      ctx.quadraticCurveTo(14, -4, 6, -24);
      ctx.stroke();
      leaf(ctx, -12, -8, 22, -0.8, def.leaf);
      leaf(ctx, 12, -6, 22, 0.8, def.leafDark);
    } else {
      ctx.strokeStyle = def.leafDark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.quadraticCurveTo(-20, 0, -24, -14);
      ctx.moveTo(0, 16);
      ctx.quadraticCurveTo(20, 2, 26, -10);
      ctx.stroke();
      leaf(ctx, -18, -10, 26, -0.7, def.leaf);
      leaf(ctx, 18, -6, 26, 0.7, def.leafDark);
      ctx.fillStyle = '#f7b731';
      ctx.beginPath();
      ctx.arc(0, 6, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    if (cropId === 'lettuce') {
      ctx.fillStyle = def.leaf;
      ctx.beginPath();
      ctx.arc(0, -2, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.arc(-12, -10, 14, 0, Math.PI * 2);
      ctx.arc(12, -8, 13, 0, Math.PI * 2);
      ctx.arc(0, 8, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'carrot') {
      leaf(ctx, -14, -6, 42, -0.45, def.leaf);
      leaf(ctx, 0, -12, 46, 0, def.leafDark);
      leaf(ctx, 14, -6, 42, 0.45, def.leaf);
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.moveTo(-13, 8);
      ctx.lineTo(13, 8);
      ctx.lineTo(4, 34);
      ctx.lineTo(-4, 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c96a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 16);
      ctx.lineTo(8, 16);
      ctx.moveTo(-6, 24);
      ctx.lineTo(6, 24);
      ctx.stroke();
    } else if (cropId === 'tomato') {
      ctx.strokeStyle = def.leafDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.quadraticCurveTo(-18, -8, -6, -32);
      ctx.moveTo(0, 20);
      ctx.quadraticCurveTo(18, -6, 8, -30);
      ctx.stroke();
      leaf(ctx, -16, -12, 26, -0.8, def.leaf);
      leaf(ctx, 16, -10, 26, 0.8, def.leafDark);
      leaf(ctx, 0, -28, 24, 0, def.leaf);
      ctx.fillStyle = def.fruit;
      for (const [fx, fy, r] of [[-14, 2, 11], [14, 6, 11], [0, -12, 10]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.fruit;
      }
    } else {
      ctx.strokeStyle = def.leafDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.quadraticCurveTo(-26, 4, -30, -16);
      ctx.moveTo(0, 22);
      ctx.quadraticCurveTo(26, 6, 32, -12);
      ctx.stroke();
      leaf(ctx, -24, -12, 30, -0.7, def.leaf);
      leaf(ctx, 24, -8, 30, 0.7, def.leafDark);
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 8, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d2691e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.quadraticCurveTo(-14, 8, -12, 24);
      ctx.moveTo(12, -8);
      ctx.quadraticCurveTo(14, 8, 12, 24);
      ctx.stroke();
      ctx.fillStyle = '#7a4a12';
      ctx.fillRect(-3, -16, 6, 10);
    }
  }
  ctx.restore();
}

function drawRightPanel(ctx, state) {
  drawCalendarPanel(ctx, state);
  drawSeedShop(ctx, state);
  drawHarvestPanel(ctx, state);
  drawToolTray(ctx, state);
}

function drawCalendarPanel(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, PANEL_X, 72, PANEL_W, 166, 14);
  ctx.fill();
  text(ctx, '📅  Season Calendar', PANEL_X + 12, 90, 15, '#2f5d23', '800');
  const season = seasonOfDay(state.day);
  text(ctx, `Bonus: ${CROPS[season.bonusCrop].name} ×2`, PANEL_X + PANEL_W - 12, 90, 12, season.accent, '700', 'right');
  for (let s = 0; s < SEASONS.length; s++) {
    const y = 104 + s * 32;
    const isCurrent = s === seasonIndexOfDay(state.day);
    text(ctx, SEASONS[s].name.slice(0, 3), PANEL_X + 12, y + 13, 13, isCurrent ? SEASONS[s].accent : '#777777', '800');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const x = PANEL_X + 62 + d * 36;
      const isToday = dayNum === state.day;
      const isPast = dayNum < state.day;
      ctx.fillStyle = isToday ? SEASONS[s].accent : isPast ? '#e8e8e8' : '#f4f4f4';
      roundRect(ctx, x, y, 32, 26, 6);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text(ctx, String(d + 1), x + 16, y + 13, 12, isToday ? '#ffffff' : isPast ? '#aaaaaa' : '#444444', '700', 'center');
    }
  }
}

function drawSeedShop(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, PANEL_X, 250, PANEL_W, 180, 14);
  ctx.fill();
  text(ctx, '🌱  Seed Shop', PANEL_X + 12, 268, 15, '#2f5d23', '800');
  text(ctx, 'row = pick · + = buy', PANEL_X + PANEL_W - 12, 268, 11, '#888888', '600', 'right');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const def = CROPS[id];
    const r = seedRowRect(i);
    const selected = state.tool === id;
    ctx.fillStyle = selected ? '#e6f4d7' : '#f8f8f8';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#5da85f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.arc(r.x + 18, r.y + 17, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1} · ${def.name}`, r.x + 34, r.y + 12, 14, '#333333', '700');
    text(ctx, `${def.blurb} · ${def.seedCost}c`, r.x + 34, r.y + 26, 11, '#888888', '600');
    text(ctx, `× ${state.seeds[id]}`, r.x + 196, r.y + 17, 14, '#333333', '700');
    const b = buySeedRect(i);
    ctx.fillStyle = '#2f7d32';
    roundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    text(ctx, '+', b.x + 15, b.y + 14, 18, '#ffffff', '800', 'center');
    if (isSeasonBonus(id, state.day)) {
      text(ctx, '×2', r.x + 168, r.y + 17, 12, '#d2691e', '800');
    }
  }
}

function drawHarvestPanel(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, PANEL_X, 442, PANEL_W, 132, 14);
  ctx.fill();
  text(ctx, '🧺  Harvest Basket', PANEL_X + 12, 459, 16, '#2f5d23', '800');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const def = CROPS[id];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = PANEL_X + 12 + col * 164;
    const y = 484 + row * 30;
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.arc(x + 8, y, 8, 0, Math.PI * 2);
    ctx.fill();
    const price = sellPriceOf(id, state.day, CROPS);
    text(ctx, `${def.name} ×${state.harvest[id]}`, x + 20, y - 6, 12, '#333333', '700');
    text(ctx, `${price}c each`, x + 20, y + 8, 11, isSeasonBonus(id, state.day) ? '#d2691e' : '#888888', '700');
  }
  const value = basketValue(state);
  const r = sellButtonRect();
  ctx.fillStyle = value > 0 ? '#f5b301' : '#cccccc';
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  text(ctx, value > 0 ? `Sell All — ${value} coins  (S)` : 'Sell All — basket empty', r.x + r.w / 2, r.y + 14, 14, value > 0 ? '#5b3a00' : '#777777', '800', 'center');
}

function drawToolTray(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, PANEL_X, 578, PANEL_W, 70, 14);
  ctx.fill();
  for (let i = 0; i < TOOL_IDS.length; i++) {
    const id = TOOL_IDS[i];
    const r = toolRect(i);
    const selected = state.tool === id;
    ctx.fillStyle = selected ? '#fff3c4' : '#f4f4f4';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f5b301';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (id === 'can') {
      drawWateringCan(ctx, r.x + 28, r.y + 26, 0, 0.62);
      text(ctx, 'Q', r.x + 28, r.y + 46, 11, '#555555', '800', 'center');
    } else {
      ctx.save();
      ctx.translate(r.x + 28, r.y + 24);
      ctx.scale(0.72, 0.72);
      drawPlant(ctx, 0, 0, id, 3, 0);
      ctx.restore();
      text(ctx, String(i), r.x + 28, r.y + 46, 11, '#555555', '800', 'center');
    }
  }
}

function drawBottomBar(ctx, state, now) {
  ctx.fillStyle = 'rgba(47,93,35,0.92)';
  roundRect(ctx, 12, 652, 1240, 56, 12);
  ctx.fill();
  const fresh = now < state.messageUntil;
  text(ctx, fresh ? state.message : 'Click a bed to plant, water or harvest. Keys: 1–4 seeds · Q can · N end day · S sell · M mute.', 28, 680, 15, '#ffffff', '600');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The watering can, drawn at the cursor when it is the active tool. */
export function drawWateringCan(ctx, x, y, now, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.12 + Math.sin(now / 500) * 0.03);
  ctx.fillStyle = '#5b8fb9';
  ctx.beginPath();
  ctx.moveTo(-16, -12);
  ctx.lineTo(16, -12);
  ctx.lineTo(12, 16);
  ctx.lineTo(-12, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a7ba6';
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(34, -22);
  ctx.lineTo(38, -14);
  ctx.lineTo(18, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a7ba6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 2, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb3d9';
  ctx.fillRect(-14, -18, 28, 6);
  ctx.restore();
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 330, 110, 620, 440, 20);
  ctx.fill();
  ctx.strokeStyle = '#5da85f';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌱 Garden Bloom', 640, 170, 44, '#2f5d23', '800', 'center');
  text(ctx, "A Gardener's Year — 28 days, four seasons", 640, 210, 18, '#5b7a4a', '600', 'center');
  const lines = [
    'Pick a seed (1–4), click an empty bed to plant it.',
    'Water with the can (Q) — moist soil grows crops overnight.',
    'Click a ripe crop to harvest it, then sell it from the basket (S).',
    'Each season doubles one crop: plant for the season, not just today.',
    'Lettuce 1 day · Carrot 2 · Tomato 3 · Pumpkin 5 — slow crops pay more.',
    'Finish the year with the fattest purse. Good luck, gardener!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 258 + i * 30, 15, '#444444', '600', 'center'));
  drawButton(ctx, startButtonRect(), 'Start Gardening', '#2f7d32', '#ffffff');
  if (state.best > 0) text(ctx, `Best year so far: ${state.best} coins`, 640, 566 - 20, 14, '#888888', '600', 'center');
  text(ctx, 'Keys: 1–4 seeds · Q watering can · N end day · S sell · M mute · R restart', 640, 566 + 8, 13, '#999999', '600', 'center');
}

function drawSummaryScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 320, 96, 640, 470, 20);
  ctx.fill();
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🎉  The Year Is Done!', 640, 150, 36, '#2f5d23', '800', 'center');
  const rating =
    state.coins >= 600 ? 'Master Gardener' :
    state.coins >= 400 ? 'Green Thumb' :
    state.coins >= 250 ? 'Sprouting Star' : 'Eager Seedling';
  text(ctx, `Your title: ${rating}`, 640, 196, 20, '#d2691e', '800', 'center');
  const rows = [
    ['Final purse', `${state.coins} coins`],
    ['Coins earned all year', `${state.totalEarned} coins`],
    ['Crops planted', `${state.totalPlanted}`],
    ['Crops harvested', `${state.totalHarvested}`],
    ['Best year before', `${state.best} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 246 + i * 36;
    text(ctx, label, 420, y, 16, '#555555', '600');
    text(ctx, value, 860, y, 16, '#2f5d23', '800', 'right');
  });
  drawButton(ctx, againButtonRect(), 'Play Again  (R)', '#2f7d32', '#ffffff');
}
