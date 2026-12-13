// render.js — draws the harbour scene and HUD every frame: sky, water, pier,
// fisher, line, bobber, the fish on the end of it, tension and catch counters.
// Clickable buttons register themselves here; main.js hit-tests them.

import { INK, roundedRect, panel, text, outlinedText, drawFish, drawFisher, drawSplash, drawCoin, drawBaitIcon } from './art.js';
import { spotById, timeOfDay, TIME_LABEL, TIME_SKY, BAITS } from './spots.js';
import { speciesById, SPECIES } from './species.js';
import { basketValue, clockLabel } from './state.js';
import { questLabel } from './engine.js';

export const W = 1280;
export const H = 800;
export const WATER_Y = 452;

export let buttons = [];
export function resetButtons() { buttons = []; }

export function registerButton(id, x, y, w, h) {
  buttons.push({ id, x, y, w, h });
}

export function drawButton(ctx, id, x, y, w, h, label, opts = {}) {
  const { fill = '#ffffff', color = INK, size = 21, active = false, disabled = false } = opts;
  ctx.save();
  if (disabled) ctx.globalAlpha = 0.45;
  ctx.shadowColor = 'rgba(10,50,80,0.3)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundedRect(ctx, x, y, w, h, 13);
  ctx.fillStyle = active ? '#ffd94d' : fill;
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, x, y, w, h, 13);
  ctx.strokeStyle = INK; ctx.lineWidth = active ? 4 : 2.6; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, color, 'center', 900);
  if (!disabled) buttons.push({ id, x, y, w, h });
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function drawScene(ctx, state) {
  const spot = spotById(state.spotId);
  const tod = timeOfDay(state.clockMin);
  const sky = TIME_SKY[tod];
  const t = state.time;

  // Sky and sun.
  ctx.fillStyle = gradient(ctx, 0, 0, 0, WATER_Y, [[0, sky.top], [1, sky.mid]]);
  ctx.fillRect(0, 0, W, WATER_Y);
  const sunX = 1050, sunY = 90 + sky.sunY * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,246,190,0.95)');
  glow.addColorStop(1, 'rgba(255,246,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fillStyle = sky.sun; ctx.fill();
  ctx.strokeStyle = 'rgba(224,138,0,0.65)'; ctx.lineWidth = 4; ctx.stroke();

  drawClouds(ctx, t);
  drawDistantHarbour(ctx, spot, t);

  // Water body: bright turquoise with depth.
  ctx.fillStyle = gradient(ctx, 0, WATER_Y, 0, H, [[0, spot.water[0]], [1, spot.water[1]]]);
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#fff7cc';
  for (let i = 0; i < 26; i++) {
    const gy = WATER_Y + 14 + i * 13;
    const gw = 30 + ((i * 53) % 90) + i * 3;
    const gx = sunX - gw / 2 + Math.sin(t * 1.6 + i * 1.7) * 22;
    roundedRect(ctx, gx, gy, gw, 5, 3); ctx.fill();
  }
  ctx.restore();
  // Light rays underwater.
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const rx = 180 + i * 200 + Math.sin(t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 70, WATER_Y);
    ctx.lineTo(rx + 190, H);
    ctx.lineTo(rx + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  drawSeabed(ctx, spot, t);
  drawAmbientFish(ctx, state);
  drawSurface(ctx, t);
  drawPlatform(ctx, spot, t);

  // Fisher + rod; bend follows charge power or line tension.
  let bend = 0.08 + Math.sin(t * 1.8) * 0.02;
  if (state.phase === 'charging' && state.cast) bend = 0.15 + state.cast.power / 100 * 0.55;
  if (state.phase === 'reeling' && state.cast) bend = 0.25 + state.cast.tension / 115 * 0.75;
  if (state.phase === 'bite') bend = 0.75;
  const reelSpin = state.phase === 'reeling' ? t * 14 : t * 0.6;
  const tip = drawFisher(ctx, 185, WATER_Y - 6, bend, reelSpin);

  drawLineAndCatch(ctx, state, tip);
  drawHud(ctx, state);
  drawBottomBar(ctx, state);
  if (state.messageT > 0 && state.message) {
    const w = Math.min(920, 60 + state.message.length * 11.5);
    panel(ctx, W / 2 - w / 2, 84, w, 52, 'rgba(255,248,220,0.97)');
    text(ctx, state.message, W / 2, 111, 23, INK, 'center', 900);
  }
}

function drawClouds(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const clouds = [[210, 120, 1], [560, 86, 0.75], [860, 150, 0.9], [1180, 96, 0.65]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + t * 7 * s) % (W + 260)) - 130;
    for (const [ox, oy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -18, 30]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox * s, cy + oy * s, r * s * 1.35, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gulls.
  ctx.strokeStyle = 'rgba(23,58,77,0.75)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const gx = 340 + i * 210 + Math.sin(t * 0.7 + i * 2) * 26;
    const gy = 150 + (i % 2) * 44 + Math.cos(t * 1.3 + i) * 8;
    const flap = Math.sin(t * 6 + i * 1.8) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy + flap);
    ctx.quadraticCurveTo(gx - 6, gy - 7, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 7, gx + 17, gy + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDistantHarbour(ctx, spot, t) {
  // Far headland.
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, WATER_Y - 92, 520, WATER_Y - 34);
  ctx.quadraticCurveTo(820, WATER_Y - 96, 1080, WATER_Y - 40);
  ctx.quadraticCurveTo(1200, WATER_Y - 66, W, WATER_Y - 26);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(46,125,110,0.5)';
  ctx.fill();
  // Lighthouse on the right point.
  const lx = 1176, ly = WATER_Y - 30;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly); ctx.lineTo(lx - 11, ly - 108); ctx.lineTo(lx + 11, ly - 108); ctx.lineTo(lx + 17, ly);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#e64533';
  ctx.fillRect(lx - 14.5, ly - 82, 29, 20);
  ctx.fillRect(lx - 16, ly - 40, 32, 20);
  ctx.fillStyle = '#ffd94d';
  roundedRect(ctx, lx - 12, ly - 128, 24, 22, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx - 16, ly - 128); ctx.lineTo(lx, ly - 148); ctx.lineTo(lx + 16, ly - 128);
  ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
  // Little sailboats bobbing.
  for (const [bx, s, sail] of [[690, 1, '#ffffff'], [905, 0.7, '#ffd94d']]) {
    const by = WATER_Y - 8 + Math.sin(t * 1.4 + bx) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 34 * s, by); ctx.lineTo(bx + 36 * s, by); ctx.lineTo(bx + 24 * s, by + 13 * s); ctx.lineTo(bx - 22 * s, by + 13 * s);
    ctx.closePath(); ctx.fillStyle = '#b3542e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by - 62 * s); ctx.lineTo(bx + 30 * s, by - 6);
    ctx.closePath(); ctx.fillStyle = sail; ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 3, by - 58 * s); ctx.lineTo(bx - 26 * s, by - 6); ctx.lineTo(bx - 3, by - 6);
    ctx.closePath(); ctx.fillStyle = '#ffe9ec'; ctx.fill(); ctx.stroke();
  }
  if (spot.prop === 'reeds') drawReeds(ctx, 1080, WATER_Y, t, 7);
  if (spot.prop === 'lagoon') {
    // Pink blossom tree leaning over the lagoon.
    // Pink water lilies drifting on the lagoon surface.
    for (let i = 0; i < 7; i++) {
      const px = 560 + i * 96 + Math.sin(t * 0.9 + i * 1.8) * 9;
      const py = WATER_Y + 12 + (i % 3) * 13;
      ctx.beginPath(); ctx.ellipse(px, py, 27, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2e9e6b'; ctx.fill();
      ctx.strokeStyle = 'rgba(23,58,77,0.4)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ff8fb8';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(a) * 8, py - 7 + Math.sin(a) * 3.4, 8, 5.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(px, py - 7, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd94d'; ctx.fill();
    }
  }
}

function drawReeds(ctx, x, baseY, t, count) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const rx = x + i * 17;
    const sway = Math.sin(t * 1.6 + i * 1.3) * 7;
    const hgt = 96 + (i % 3) * 30;
    ctx.strokeStyle = '#2e8f57'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(rx, baseY + 26);
    ctx.quadraticCurveTo(rx + sway * 0.4, baseY - hgt * 0.6, rx + sway, baseY - hgt);
    ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    roundedRect(ctx, rx + sway - 5, baseY - hgt - 26, 10, 34, 5); ctx.fill();
  }
  ctx.restore();
}

function drawSeabed(ctx, spot, t) {
  // Sand floor.
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 742);
  ctx.quadraticCurveTo(320, 712, 640, 740);
  ctx.quadraticCurveTo(980, 766, W, 728);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = '#f2d492';
  ctx.fill();
  ctx.save();
  ctx.fillStyle = 'rgba(184,134,11,0.35)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % W;
    const sy = 748 + ((i * 37) % 42);
    ctx.beginPath(); ctx.ellipse(sx, sy, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Kelp strands swaying.
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const kx = 90 + i * 145 + (i % 3) * 26;
    const sway = Math.sin(t * 1.2 + i * 1.7) * 16;
    ctx.strokeStyle = i % 2 ? '#1e9e6b' : '#27b37e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(kx, 758);
    ctx.bezierCurveTo(kx - 22, 690, kx + 24 + sway, 640, kx + sway, 572 + (i % 3) * 26);
    ctx.stroke();
    ctx.fillStyle = '#3fd08c';
    for (let j = 0; j < 4; j++) {
      const ly = 716 - j * 38;
      ctx.beginPath();
      ctx.ellipse(kx + Math.sin(t * 1.2 + i + j) * 12 + (j % 2 ? 15 : -15), ly, 17, 7, j % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (spot.prop === 'coral' || spot.prop === 'lagoon') drawCoral(ctx, t);
  if (spot.prop === 'reeds') drawReeds(ctx, 30, 760, t, 5);
  // Rocks and shells.
  ctx.fillStyle = '#7d99ad';
  for (const [rx, ry, rw] of [[430, 748, 74], [1010, 756, 92], [700, 762, 54]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, rw / 4.4, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(23,58,77,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.fillStyle = '#ffd9ec';
  for (let i = 0; i < 7; i++) {
    const sx = 150 + i * 165;
    ctx.beginPath(); ctx.arc(sx, 772 - (i % 2) * 8, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e58bb1'; ctx.lineWidth = 2; ctx.stroke();
  }
  // Treasure chest easter egg on the deep spots.
  if (spot.prop === 'boat' || spot.prop === 'lagoon') {
    ctx.fillStyle = '#8a5a2b';
    roundedRect(ctx, 1136, 716, 76, 44, 8); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    roundedRect(ctx, 1136, 716, 76, 13, 6); ctx.fill(); ctx.stroke();
    roundedRect(ctx, 1166, 728, 16, 20, 4); ctx.fill(); ctx.stroke();
  }
}

function drawCoral(ctx, t) {
  const corals = [[520, 756, '#ff7d9c', 1], [640, 766, '#ff9e57', 0.8], [880, 752, '#c084fc', 1.1], [1120, 764, '#ff7d9c', 0.75]];
  ctx.save();
  ctx.lineCap = 'round';
  for (const [cx, cy, color, s] of corals) {
    ctx.strokeStyle = color;
    const branches = [[0, -64, 13], [-30, -44, 10], [30, -48, 10], [-16, -78, 8], [18, -82, 8]];
    for (const [ox, oy, w] of branches) {
      ctx.lineWidth = w * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + ox * 0.4 * s, cy + oy * 0.55 * s, cx + ox * s + Math.sin(t * 1.5 + cx) * 2, cy + oy * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + ox * s, cy + oy * s, w * 0.55 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
    }
  }
  // Anemone dots.
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i < 16; i++) {
    const ax = 470 + ((i * 61) % 720);
    const ay = 742 + ((i * 29) % 30);
    ctx.beginPath(); ctx.arc(ax, ay, 5 + Math.sin(t * 3 + i) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawAmbientFish(ctx, state) {
  const t = state.time;
  const pool = SPECIES.filter((s) => s.spots.includes(state.spotId));
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const sp = pool[i % pool.length];
    const speed = 26 + (i % 3) * 13;
    const dir = i % 2 ? -1 : 1;
    const span = W + 320;
    let fx = ((i * 331 + t * speed * dir) % span + span) % span - 160;
    const fy = 540 + (i % 4) * 52 + Math.sin(t * 1.7 + i * 2.2) * 13;
    ctx.globalAlpha = 0.34 + (i % 3) * 0.12;
    drawFish(ctx, sp, fx, fy, 62 + (i % 3) * 26, dir, t * 2.4 + i * 1.9);
  }
  ctx.restore();
  // Bubbles rising.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const bx = (i * 149 + Math.sin(t + i) * 14) % W;
    const by = H - ((t * (26 + (i % 4) * 9) + i * 97) % 330);
    ctx.beginPath(); ctx.arc(bx, by, 3 + (i % 3) * 2.2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawSurface(ctx, t) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    ctx.lineTo(x, WATER_Y + Math.sin(t * 2.2 + x * 0.02) * 4);
  }
  ctx.lineTo(W, WATER_Y + 16);
  ctx.lineTo(0, WATER_Y + 16);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 32) {
    const y = WATER_Y + Math.sin(t * 2.2 + x * 0.02) * 4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPlatform(ctx, spot, t) {
  if (spot.prop === 'boat') {
    // Fishing boat hull under the fisher.
    ctx.beginPath();
    ctx.moveTo(18, WATER_Y - 16);
    ctx.lineTo(402, WATER_Y - 16);
    ctx.quadraticCurveTo(372, WATER_Y + 52, 300, WATER_Y + 58);
    ctx.lineTo(96, WATER_Y + 58);
    ctx.quadraticCurveTo(40, WATER_Y + 44, 18, WATER_Y - 16);
    ctx.closePath();
    ctx.fillStyle = '#c2542e'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(30, WATER_Y - 16, 362, 15);
    ctx.strokeRect(30, WATER_Y - 16, 362, 15);
    text(ctx, 'TIDELEDGER', 210, WATER_Y + 26, 25, '#ffffff', 'center', 900);
    // Mast and lantern.
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(66, WATER_Y - 14); ctx.lineTo(66, WATER_Y - 190); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(66, WATER_Y - 186); ctx.lineTo(150, WATER_Y - 160); ctx.stroke();
    const sway = Math.sin(t * 2) * 6;
    ctx.beginPath(); ctx.arc(150 + sway, WATER_Y - 138, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    drawBasket(ctx, 316, WATER_Y - 16);
    return;
  }
  // Wooden pier deck.
  ctx.fillStyle = '#b07a45';
  ctx.fillRect(0, WATER_Y - 14, 392, 20);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(-4, WATER_Y - 14, 400, 20);
  ctx.strokeStyle = 'rgba(90,52,20,0.55)'; ctx.lineWidth = 2.4;
  for (let x = 34; x < 392; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, WATER_Y - 14); ctx.lineTo(x, WATER_Y + 6); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  for (const px of [46, 196, 346]) {
    ctx.fillRect(px, WATER_Y + 4, 24, 150);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.strokeRect(px, WATER_Y + 4, 24, 150);
    ctx.fillStyle = '#5e8f6e';
    ctx.fillRect(px, WATER_Y + 96, 24, 58);
    ctx.fillStyle = '#8a5a2b';
  }
  // Lantern post, bucket, coiled rope.
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, WATER_Y - 12); ctx.lineTo(40, WATER_Y - 158); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, WATER_Y - 154); ctx.lineTo(96, WATER_Y - 140); ctx.stroke();
  ctx.beginPath(); ctx.arc(98, WATER_Y - 118, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  drawBasket(ctx, 320, WATER_Y - 14);
  ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(112, WATER_Y - 20, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(112, WATER_Y - 27, 22, 7, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawBasket(ctx, x, deckY) {
  ctx.beginPath();
  ctx.moveTo(x - 36, deckY - 40);
  ctx.lineTo(x + 36, deckY - 40);
  ctx.lineTo(x + 28, deckY);
  ctx.lineTo(x - 28, deckY);
  ctx.closePath();
  ctx.fillStyle = '#d9a45b'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,72,20,0.6)'; ctx.lineWidth = 2.4;
  for (const oy of [-28, -16]) {
    ctx.beginPath(); ctx.moveTo(x - 34, deckY + oy); ctx.lineTo(x + 34, deckY + oy); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, deckY - 40, 30, Math.PI, Math.PI * 2);
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.stroke();
  // A tail poking out of the basket.
  ctx.beginPath();
  ctx.moveTo(x + 8, deckY - 42);
  ctx.lineTo(x + 30, deckY - 66);
  ctx.lineTo(x + 34, deckY - 40);
  ctx.closePath();
  ctx.fillStyle = '#57c8dc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
}

// Where a cast power lands on screen.
export function powerToX(power) {
  return 500 + (power / 100) * 660;
}

function drawLineAndCatch(ctx, state, tip) {
  const t = state.time;
  const c = state.cast;
  ctx.save();
  ctx.lineCap = 'round';

  if (state.phase === 'idle' || state.phase === 'title' || state.phase === 'catch' || state.phase === 'panel') {
    // Line dangling from the rod tip with the chosen bait.
    const bx = tip.x + 26 + Math.sin(t * 1.6) * 7;
    const by = tip.y + 128;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 40, tip.y + 70, bx, by); ctx.stroke();
    drawBobber(ctx, bx, by - 44);
    drawBaitIcon(ctx, state.baitId, bx, by + 6, 17);
    ctx.restore();
    return;
  }
  if (!c) { ctx.restore(); return; }

  if (state.phase === 'charging') {
    // Sweet ring on the water + where this power would land.
    const spot = spotById(state.spotId);
    const [lo, hi] = spot.sweetPower;
    const widen = state.gear.rod * 4;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,77,0.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.ellipse((powerToX(lo - widen) + powerToX(hi + widen)) / 2, WATER_Y + 6,
      (powerToX(hi + widen) - powerToX(lo - widen)) / 2, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const landX = powerToX(c.power);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 6, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
    outlinedText(ctx, 'SWEET SPOT', (powerToX(lo) + powerToX(hi)) / 2, WATER_Y - 34, 24, '#ffd94d');
    ctx.restore();
    const bx = tip.x + 30, by = tip.y + 110;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(bx, by); ctx.stroke();
    drawBobber(ctx, bx, by - 40);
    drawBaitIcon(ctx, state.baitId, bx, by + 4, 17);
    ctx.restore();
    return;
  }

  if (state.phase === 'flying') {
    const startX = tip.x + 30, startY = tip.y + 60;
    const endX = powerToX(c.power), endY = WATER_Y + 4;
    const p = Math.min(1, c.flyT);
    const bx = startX + (endX - startX) * p;
    const by = startY + (endY - startY) * p - Math.sin(p * Math.PI) * 190;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 60, bx, by); ctx.stroke();
    drawBobber(ctx, bx, by);
    ctx.restore();
    return;
  }

  const bobberX = powerToX(c.power);

  if (state.phase === 'waiting' || state.phase === 'bite') {
    const biting = state.phase === 'bite';
    const bobY = WATER_Y + (biting ? 26 : Math.sin(t * 2.6) * 5 - 2);
    // Curious fish shadow circling the bait underwater.
    const sp = c.pendingSpecies;
    if (sp) {
      const approach = biting ? 1 : Math.min(1, 1 - c.biteIn / 3);
      const fx = bobberX + 190 - approach * 150 + Math.sin(t * 2.2) * 18;
      ctx.globalAlpha = 0.85;
      drawFish(ctx, sp, fx, WATER_Y + 118 + Math.sin(t * 3) * 10, 96, -1, t * 3);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.moveTo(bobberX, bobY + 30); ctx.lineTo(fx - 40, WATER_Y + 104); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bobberX) / 2, Math.min(tip.y, bobY) + 46, bobberX, bobY);
    ctx.stroke();
    if (biting) {
      drawSplash(ctx, bobberX, WATER_Y + 4, 1.15, t);
      drawBobber(ctx, bobberX, bobY);
      // The bite cue: huge, unmissable.
      const pulse = 1 + Math.sin(t * 14) * 0.1;
      ctx.save();
      ctx.translate(bobberX + 58, WATER_Y - 96);
      ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd94d'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      text(ctx, '!', 0, 4, 66, '#e64533', 'center', 900);
      ctx.restore();
      outlinedText(ctx, 'STRIKE!  SPACE / CLICK', bobberX, WATER_Y - 176, 34, '#ffffff');
    } else {
      // Gentle nibble ripples.
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
      for (let i = 0; i < 2; i++) {
        const r = 16 + ((t * 26 + i * 22) % 40);
        ctx.globalAlpha = 1 - r / 60;
        ctx.beginPath(); ctx.ellipse(bobberX, WATER_Y + 6, r * 1.8, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      drawBobber(ctx, bobberX, bobY);
    }
    ctx.restore();
    return;
  }

  if (state.phase === 'reeling' && c.fish) {
    const sp = c.fish;
    const p = c.progress / 100;
    const fishLen = 120 + Math.min(150, c.sizeCm * 1.15);
    const fx = 1010 - p * 540 + Math.sin(t * 7) * (6 + c.surge * 14);
    const fy = 618 - p * 120 + Math.sin(t * 5.2) * (10 + c.surge * 22);
    // Taut line from rod tip to the fish's mouth, vibrating under strain.
    const mouthX = fx - fishLen * 0.5;
    const mouthY = fy - 6;
    const vib = c.tension > 78 ? Math.sin(t * 60) * 3 : 0;
    ctx.strokeStyle = c.tension > 88 ? '#ff5c47' : '#ffffff';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 - 26 + vib, mouthX, mouthY);
    ctx.stroke();
    // Splash where the line cuts the surface.
    const surfX = tip.x + (mouthX - tip.x) * ((WATER_Y - tip.y) / Math.max(1, mouthY - tip.y));
    drawSplash(ctx, surfX, WATER_Y + 4, 0.9 + c.surge * 0.7, t);
    drawSplash(ctx, fx, WATER_Y + 6, 0.55 + c.surge * 0.5, t + 0.4);
    // The fish, fighting.
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(Math.sin(t * 5.2) * 0.14 * (0.5 + c.surge));
    drawFish(ctx, sp, 0, 0, fishLen, -1, t * (3 + c.surge * 4));
    ctx.restore();
    // Hook glint at the mouth.
    ctx.beginPath(); ctx.arc(mouthX, mouthY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.restore();
}

function drawBobber(ctx, x, y) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 14, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#e64533'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x, y - 30); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - 34, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(13,64,86,0.94)';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 66, W, 4);
  text(ctx, 'TIDELEDGER', 22, 34, 30, '#ffd94d', 'left', 900);
  const spot = spotById(state.spotId);
  const tod = TIME_LABEL[timeOfDay(state.clockMin)];
  text(ctx, `Day ${state.day} · ${clockLabel(state.clockMin)} ${tod}`, 252, 34, 23, '#ffffff', 'left', 800);
  text(ctx, spot.name, 560, 34, 23, '#aee9ff', 'left', 800);
  // Caught counter and basket value — the day counted, always visible.
  text(ctx, `Fish today: ${state.caughtToday}`, 742, 34, 23, '#ffffff', 'left', 900);
  drawCoin(ctx, 948, 33, 14);
  text(ctx, `${state.coins}`, 970, 34, 24, '#ffd94d', 'left', 900);
  drawButton(ctx, 'map', 1036, 10, 70, 46, 'Spots', { size: 19 });
  drawButton(ctx, 'log', 1112, 10, 62, 46, 'Log', { size: 19 });
  drawButton(ctx, 'shop', 1180, 10, 84, 46, 'Market', { size: 19 });

  // Ledger card, top-right under the bar: what the day is worth so far.
  if (state.phase !== 'panel' && state.phase !== 'catch' && state.phase !== 'title') {
    panel(ctx, 932, 84, 330, 104, 'rgba(255,252,244,0.94)');
    text(ctx, "TODAY'S LEDGER", 954, 106, 18, '#8a6d1f', 'left', 900);
    text(ctx, `Basket: ${state.basket.length} fish · ${basketValue(state)}c`, 954, 134, 22, INK, 'left', 900);
    text(ctx, `Sold today: ${state.earnedToday}c`, 954, 162, 20, '#33566b', 'left', 800);
    const q = questLabel(state);
    if (q) {
      panel(ctx, 932, 198, 330, 44, state.questDone ? 'rgba(209,250,229,0.95)' : 'rgba(255,243,205,0.95)');
      text(ctx, q, 1097, 221, 19, INK, 'center', 900);
    }
  }
}

function drawBottomBar(ctx, state) {
  const t = state.time;
  if (state.phase === 'panel' || state.phase === 'title' || state.phase === 'catch') return;

  if (state.phase === 'reeling' && state.cast && state.cast.fish) {
    const c = state.cast;
    // Tension bar: green safe zone, red snap zone, needle reads the fight.
    panel(ctx, 300, 676, 680, 106, 'rgba(255,252,244,0.96)');
    text(ctx, `${c.fish.name} · ${Math.round(c.sizeCm)} cm`, 330, 702, 24, INK, 'left', 900);
    const surging = c.surge > 0.72;
    text(ctx, surging ? 'SURGE — EASE OFF!' : 'Lull — REEL!  (hold SPACE / mouse)',
      950, 702, 22, surging ? '#d92d20' : '#12805c', 'right', 900);
    const bx = 330, bw = 620, by = 722;
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#7dd87d'); grad.addColorStop(0.55, '#ffd94d');
    grad.addColorStop(0.8, '#ff9e57'); grad.addColorStop(1, '#e64533');
    roundedRect(ctx, bx, by, bw, 24, 12);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    text(ctx, 'LINE TENSION', bx + bw / 2, by + 13, 16, 'rgba(23,58,77,0.75)', 'center', 900);
    const nx = bx + Math.min(1, c.tension / 115) * bw;
    ctx.strokeStyle = c.tension > 88 ? '#e64533' : INK;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(nx, by - 4); ctx.lineTo(nx, by + 28); ctx.stroke();
    ctx.beginPath(); ctx.arc(nx, by + 12, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = c.tension > 88 ? '#e64533' : INK; ctx.lineWidth = 3.4; ctx.stroke();
    // Landing progress.
    roundedRect(ctx, bx, by + 34, bw, 16, 8);
    ctx.fillStyle = '#d7e6ee'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    if (c.progress > 1) {
      roundedRect(ctx, bx + 2, by + 36, (bw - 4) * c.progress / 100, 12, 6);
      ctx.fillStyle = '#12805c'; ctx.fill();
    }
    outlinedText(ctx, `Landing ${Math.round(c.progress)}%`, bx + bw / 2, by + 43, 15, '#ffffff');
    return;
  }

  if (state.phase === 'charging' && state.cast) {
    panel(ctx, 300, 688, 680, 92, 'rgba(255,252,244,0.96)');
    text(ctx, 'CAST POWER — release in the sweet spot!', 640, 714, 24, INK, 'center', 900);
    const spot = spotById(state.spotId);
    const [lo, hi] = spot.sweetPower;
    const widen = state.gear.rod * 4;
    const bx = 340, bw = 600, by = 734;
    roundedRect(ctx, bx, by, bw, 26, 13);
    ctx.fillStyle = '#d7e6ee'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    roundedRect(ctx, bx + bw * (lo - widen) / 100, by + 2, bw * (hi - lo + widen * 2) / 100, 22, 10);
    ctx.fillStyle = '#ffd94d'; ctx.fill();
    const px = bx + bw * state.cast.power / 100;
    ctx.fillStyle = '#e64533';
    roundedRect(ctx, px - 6, by - 6, 12, 38, 5); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    return;
  }

  // Idle / waiting / bite: bait chips + hint.
  panel(ctx, 18, 684, 560, 98, 'rgba(255,252,244,0.94)');
  text(ctx, 'BAIT  (Q / E)', 38, 706, 17, '#8a6d1f', 'left', 900);
  BAITS.forEach((bait, i) => {
    const x = 38 + i * 132;
    const active = state.baitId === bait.id;
    const stock = state.baitStock[bait.id];
    roundedRect(ctx, x, 722, 122, 48, 12);
    ctx.fillStyle = active ? '#ffd94d' : '#ffffff'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = active ? 4 : 2.4; ctx.stroke();
    drawBaitIcon(ctx, bait.id, x + 22, 746, 14);
    text(ctx, bait.name.split(' ')[1] || bait.name, x + 80, 738, 18, INK, 'center', 900);
    text(ctx, stock === Infinity ? '∞' : `× ${stock}`, x + 80, 759, 16, '#33566b', 'center', 800);
    buttons.push({ id: `bait:${bait.id}`, x, y: 722, w: 122, h: 48 });
  });
  const hints = {
    idle: 'HOLD SPACE / MOUSE to cast  ·  1–5 spots  ·  L log  ·  M market',
    flying: 'Away it goes…',
    waiting: 'Wait for the !  — striking early spooks the fish…',
    bite: 'NOW! Strike!',
  };
  const hint = hints[state.phase] || '';
  if (hint) {
    const w = 90 + hint.length * 12.6;
    panel(ctx, W - w - 18, 706, w, 56, 'rgba(13,64,86,0.92)');
    text(ctx, hint, W - w / 2 - 18, 735, 22, '#ffffff', 'center', 900);
  }
  void t;
}
