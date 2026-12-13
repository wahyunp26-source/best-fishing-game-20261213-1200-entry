// panels.js — full-screen panels over the harbour: title, spot map, catch card,
// species logbook, market shop and the end-of-day ledger summary.

import { INK, roundedRect, panel, text, outlinedText, drawFish, drawCoin, drawBaitIcon } from './art.js';
import { W, H, drawButton, registerButton } from './render.js';
import { SPOTS, BAITS, timeOfDay, TIME_LABEL } from './spots.js';
import { SPECIES, RARITY, speciesById } from './species.js';
import { GEAR_TRACKS, basketValue, dayValue, speciesSeenCount, gearName } from './state.js';

function dim(ctx, alpha = 0.34) {
  ctx.fillStyle = `rgba(10,52,76,${alpha})`;
  ctx.fillRect(0, 70, W, H - 70);
}

export function drawTitle(ctx, state) {
  dim(ctx, 0.18);
  panel(ctx, 290, 104, 700, 540, 'rgba(255,252,244,0.97)', 26);
  outlinedText(ctx, 'TIDELEDGER', W / 2, 196, 84, '#ffb703');
  text(ctx, 'a dawn harbour fishing day', W / 2, 252, 30, '#0e7c86', 'center', 800);
  // Three harbour fish parading under the title.
  const parade = ['koi', 'snapper', 'trout'];
  parade.forEach((id, i) => {
    drawFish(ctx, speciesById(id), 470 + i * 170, 322 + Math.sin(state.time * 2.4 + i * 2) * 7,
      124, i === 1 ? -1 : 1, state.time * 2.6 + i);
  });
  const lines = [
    'Pick a spot and bait — the hour decides who bites.',
    'Hold to cast into the golden sweet spot. Strike on the !',
    'Then read the fish: reel the lulls, ease off the surges,',
    'or the line snaps. Sell the day at the market, upgrade gear,',
    'fill the logbook — 14 species, one golden legend.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 392 + i * 31, 23, INK, 'center', 700));
  drawButton(ctx, 'start', W / 2 - 170, 548, 340, 62, '▶  START FISHING', { fill: '#ffd94d', size: 27 });
  text(ctx, 'Keyboard + mouse · SPACE cast / strike / reel · M market · Shift+M mute', W / 2, 622, 19, '#33566b', 'center', 700);
}

export function drawSpotMap(ctx, state) {
  dim(ctx);
  panel(ctx, 90, 104, 1100, 620, 'rgba(255,252,244,0.98)', 24);
  outlinedText(ctx, 'CHOOSE YOUR SPOT', W / 2, 152, 46, '#ffd94d');
  text(ctx, `It is ${TIME_LABEL[timeOfDay(state.clockMin)].toLowerCase()} — different fish bite at different hours.`,
    W / 2, 194, 23, '#33566b', 'center', 800);
  SPOTS.forEach((spot, i) => {
    const x = 126 + i * 212;
    const active = state.spotId === spot.id;
    roundedRect(ctx, x, 228, 196, 372, 18);
    const g = ctx.createLinearGradient(0, 228, 0, 600);
    g.addColorStop(0, spot.sky[0]); g.addColorStop(0.42, spot.water[0]); g.addColorStop(1, spot.water[1]);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = active ? '#e08a00' : INK;
    ctx.lineWidth = active ? 6 : 3;
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 98, 262, 30, '#ffffff', 'center', 900);
    outlinedText(ctx, spot.name.toUpperCase(), x + 98, 300, 25, '#ffffff');
    text(ctx, spot.depth, x + 98, 330, 19, '#eafcff', 'center', 800);
    // The spot's signature fish.
    const locals = SPECIES.filter((s) => s.spots.includes(spot.id)).slice(0, 3);
    locals.forEach((sp, j) => {
      drawFish(ctx, sp, x + 98, 388 + j * 64, 104, j % 2 ? -1 : 1, state.time * 2 + j * 2 + i);
    });
    // Note wrapped by hand into two short lines.
    const words = spot.note.split(' ');
    let line1 = '', line2 = '';
    for (const w of words) {
      if (!line2 && (line1 + ' ' + w).trim().length <= 22) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(ctx, line1, x + 98, 566, 16.5, '#ffffff', 'center', 800);
    if (line2) text(ctx, line2, x + 98, 586, 16.5, '#ffffff', 'center', 800);
    if (active) text(ctx, '★ YOU ARE HERE', x + 98, 634, 19, '#e08a00', 'center', 900);
    // Register the whole card as a button.
    registerButton(`spot:${spot.id}`, x, 228, 196, 372);
  });
  drawButton(ctx, 'close', W / 2 - 110, 652, 220, 52, 'Back to fishing', { size: 21 });
}

export function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const rarity = RARITY[sp.rarity];
  dim(ctx, 0.16);
  panel(ctx, 120, 128, 600, 512, 'rgba(255,252,244,0.98)', 26);
  outlinedText(ctx, c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', 420, 184, 54, c.isNew ? '#ff9e57' : '#ffd94d');
  // Fish portrait over a splash of harbour blue.
  roundedRect(ctx, 160, 222, 520, 196, 20);
  const g = ctx.createLinearGradient(0, 222, 0, 418);
  g.addColorStop(0, '#7fdcf0'); g.addColorStop(1, '#1285a8');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.save();
  ctx.beginPath(); roundedRect(ctx, 160, 222, 520, 196, 20); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(420, 252 + i * 8, 190 + i * 44, 16 + i * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawFish(ctx, sp, 420, 326 + Math.sin(state.time * 3) * 6,
    Math.min(430, 190 + c.sizeCm * 1.7), -1, state.time * 3.4);
  ctx.restore();
  text(ctx, sp.name, 420, 456, 42, INK, 'center', 900);
  text(ctx, `${'★'.repeat(rarity.stars)}${'☆'.repeat(5 - rarity.stars)}  ${rarity.label}`,
    420, 494, 24, rarity.color, 'center', 900);
  const stats = `${c.sizeCm.toFixed(0)} cm   ·   ${c.weightKg.toFixed(2)} kg   ·   worth ${c.price} coins`;
  text(ctx, stats, 420, 532, 27, '#0e7c86', 'center', 900);
  if (c.isBest && !c.isNew) text(ctx, '★ Your biggest yet!', 420, 562, 21, '#e08a00', 'center', 900);
  else text(ctx, sp.blurb, 420, 562, 20, '#33566b', 'center', 700);
  text(ctx, `Basket: ${state.basket.length} fish · ${basketValue(state)}c   ·   Caught today: ${state.caughtToday}`,
    420, 596, 21, INK, 'center', 800);
  text(ctx, '▶ Click or press SPACE to keep fishing', 420, 618, 21, '#8a6d1f', 'center', 900);
  // Mini logbook beside the card: the collection filling up.
  panel(ctx, 748, 128, 412, 512, 'rgba(255,252,244,0.98)', 26);
  outlinedText(ctx, 'LOGBOOK', 954, 172, 40, '#ffd94d');
  text(ctx, `${speciesSeenCount(state)} / ${SPECIES.length} species`, 954, 208, 22, '#33566b', 'center', 900);
  SPECIES.forEach((entry, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 772 + col * 128;
    const y = 232 + row * 72;
    const seen = state.log[entry.id];
    roundedRect(ctx, x, y, 118, 62, 12);
    ctx.fillStyle = seen ? '#eafcff' : '#e3ebf0';
    ctx.fill();
    ctx.strokeStyle = seen ? RARITY[entry.rarity].color : '#9db4c2';
    ctx.lineWidth = 2.4; ctx.stroke();
    drawFish(ctx, entry, x + 59, y + 31, 88, -1, state.time * 1.8 + i, !seen);
  });
  text(ctx, `Basket ${basketValue(state)}c · Sold ${state.earnedToday}c`, 954, 606, 21, INK, 'center', 900);
}

export function drawLogbook(ctx, state) {
  dim(ctx);
  panel(ctx, 70, 96, 1140, 640, 'rgba(255,252,244,0.98)', 24);
  outlinedText(ctx, 'HARBOUR LOGBOOK', W / 2, 142, 46, '#ffd94d');
  text(ctx, `${speciesSeenCount(state)} of ${SPECIES.length} species recorded · ${state.totalCaught} fish caught all time`,
    W / 2, 184, 23, '#33566b', 'center', 800);
  SPECIES.forEach((sp, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 104 + col * 222;
    const y = 212 + row * 148;
    const entry = state.log[sp.id];
    roundedRect(ctx, x, y, 206, 134, 16);
    ctx.fillStyle = entry ? '#eafcff' : '#e3ebf0';
    ctx.fill();
    ctx.strokeStyle = entry ? RARITY[sp.rarity].color : '#9db4c2';
    ctx.lineWidth = entry ? 3.4 : 2.4;
    ctx.stroke();
    drawFish(ctx, sp, x + 103, y + 48, 128, -1, state.time * 1.6 + i, !entry);
    if (entry) {
      text(ctx, sp.name, x + 103, y + 94, 20, INK, 'center', 900);
      text(ctx, `× ${entry.count} · best ${entry.bestCm.toFixed(0)} cm`, x + 103, y + 118, 17, '#33566b', 'center', 800);
    } else {
      text(ctx, '???', x + 103, y + 94, 21, '#7a8b99', 'center', 900);
      const spotNames = sp.spots.map((id) => SPOTS.find((s) => s.id === id).name).join(' / ');
      text(ctx, spotNames, x + 103, y + 118, 15.5, '#7a8b99', 'center', 800);
    }
  });
  drawButton(ctx, 'close', W / 2 - 110, 664, 220, 50, 'Back to fishing', { size: 21 });
}

export function drawShop(ctx, state) {
  dim(ctx);
  panel(ctx, 80, 96, 1120, 640, 'rgba(255,252,244,0.98)', 24);
  outlinedText(ctx, 'HARBOUR MARKET', W / 2, 140, 46, '#ffd94d');
  drawCoin(ctx, 138, 182, 15);
  text(ctx, `Your coins: ${state.coins}`, 164, 183, 25, INK, 'left', 900);
  text(ctx, `Basket: ${state.basket.length} fish worth ${basketValue(state)}c`, 1164, 183, 25, '#0e7c86', 'right', 900);

  // Sell row with the basket contents.
  roundedRect(ctx, 116, 208, 1048, 104, 16);
  ctx.fillStyle = '#fff7dd'; ctx.fill();
  ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 3; ctx.stroke();
  if (state.basket.length === 0) {
    text(ctx, 'Your basket is empty — go catch something worth selling!', 150, 260, 24, '#8a6d1f', 'left', 800);
  } else {
    state.basket.slice(0, 8).forEach((c, i) => {
      const sp = speciesById(c.speciesId);
      const x = 176 + i * 96;
      drawFish(ctx, sp, x, 244, 82, -1, state.time * 2 + i);
      text(ctx, `${c.price}c`, x, 288, 18, INK, 'center', 900);
    });
    if (state.basket.length > 8) text(ctx, `+${state.basket.length - 8} more`, 958, 244, 20, INK, 'center', 900);
  }
  drawButton(ctx, 'sell', 972, 230, 168, 60, `SELL ALL ${basketValue(state)}c`,
    { fill: '#7dd87d', size: 21, disabled: state.basket.length === 0 });

  // Gear upgrades.
  text(ctx, 'GEAR UPGRADES', 116, 344, 22, '#8a6d1f', 'left', 900);
  GEAR_TRACKS.forEach((track, i) => {
    const x = 116 + i * 356;
    const tier = state.gear[track.id];
    roundedRect(ctx, x, 366, 340, 150, 16);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    text(ctx, track.name.toUpperCase(), x + 22, 392, 20, '#8a6d1f', 'left', 900);
    text(ctx, gearName(track.id, tier), x + 22, 424, 26, INK, 'left', 900);
    // Tier pips.
    for (let p = 0; p < 4; p++) {
      ctx.beginPath(); ctx.arc(x + 32 + p * 30, 456, 10, 0, Math.PI * 2);
      ctx.fillStyle = p <= tier ? '#ffd94d' : '#d7e6ee'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    }
    text(ctx, track.note, x + 22, 490, 17.5, '#33566b', 'left', 700);
    if (tier >= 3) {
      text(ctx, 'MAX', x + 292, 424, 24, '#12805c', 'center', 900);
    } else {
      const cost = track.costs[tier + 1];
      drawButton(ctx, `upgrade:${track.id}`, x + 196, 402, 126, 48, `▲ ${cost}c`,
        { fill: '#aee9ff', size: 21, disabled: state.coins < cost });
      text(ctx, track.tiers[tier + 1], x + 259, 468, 15.5, '#33566b', 'center', 800);
    }
  });

  // Bait restock.
  text(ctx, 'BAIT', 116, 548, 22, '#8a6d1f', 'left', 900);
  BAITS.forEach((bait, i) => {
    const x = 116 + i * 268;
    roundedRect(ctx, x, 570, 252, 92, 16);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    drawBaitIcon(ctx, bait.id, x + 40, 606, 24);
    text(ctx, bait.name, x + 76, 592, 21, INK, 'left', 900);
    const stock = state.baitStock[bait.id];
    text(ctx, stock === Infinity ? 'stock ∞' : `stock × ${stock}`, x + 76, 622, 17, '#33566b', 'left', 800);
    if (bait.price > 0) {
      drawButton(ctx, `bait-buy:${bait.id}`, x + 160, 612, 82, 40, `+5 · ${bait.price * 5}c`,
        { fill: '#ffe9ec', size: 17, disabled: state.coins < bait.price * 5 });
    } else {
      text(ctx, 'free', x + 196, 632, 18, '#12805c', 'center', 900);
    }
  });
  drawButton(ctx, 'close', W / 2 - 110, 678, 220, 48, 'Back to fishing', { size: 21 });
}

export function drawDayEnd(ctx, state) {
  dim(ctx, 0.4);
  panel(ctx, 330, 140, 620, 500, 'rgba(255,252,244,0.98)', 26);
  outlinedText(ctx, `DAY ${state.day} COMPLETE`, W / 2, 204, 50, '#ffb703');
  text(ctx, 'The harbour lamps come on. Time to tally the ledger.', W / 2, 252, 23, '#33566b', 'center', 800);
  const rows = [
    ['Fish caught today', `${state.caughtToday}`],
    ['Basket value', `${basketValue(state)} coins`],
    ['Sold today', `${state.earnedToday} coins`],
    ['Day total worth', `${dayValue(state)} coins`],
    ['Species in logbook', `${speciesSeenCount(state)} / ${SPECIES.length}`],
    ['Lifetime earnings', `${state.lifetimeEarned + basketValue(state)} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 310 + i * 46;
    if (i % 2 === 0) {
      roundedRect(ctx, 386, y - 20, 508, 40, 10);
      ctx.fillStyle = '#eafcff'; ctx.fill();
    }
    text(ctx, label, 410, y, 24, INK, 'left', 800);
    text(ctx, value, 870, y, 24, '#0e7c86', 'right', 900);
  });
  drawButton(ctx, 'next-day', W / 2 - 170, 552, 340, 60, '☀  START NEXT DAY', { fill: '#ffd94d', size: 25 });
}
