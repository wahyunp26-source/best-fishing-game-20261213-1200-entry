// main.js — boots Tideledger: canvas, keyboard + mouse input, the game loop,
// panel routing, and the ?shot= scenes used to take the entry screenshots.

import { createGame, setMessage } from './state.js';
import {
  beginCharge, updateCharge, releaseCast, updateFlight, updateWaiting,
  strikeHook, updateBiteWindow, updateReeling, dismissCatch,
  sellBasket, buyUpgrade, buyBait, newQuest, startNextDay,
} from './engine.js';
import { W, H, buttons, resetButtons, drawScene } from './render.js';
import { drawTitle, drawSpotMap, drawCatchCard, drawLogbook, drawShop, drawDayEnd } from './panels.js';
import { BAITS, SPOTS } from './spots.js';
import { speciesById } from './species.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';
canvas.width = W;
canvas.height = H;

const state = createGame();
newQuest(state);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) setupShotScene(shot);

// ---------- input ----------

let holding = false;
let reelClickT = 0;

function pressAction() {
  if (state.phase === 'title') { startDay(); return; }
  if (state.phase === 'catch') { dismissCatch(state); sfx.soundClick(); return; }
  if (state.phase === 'panel') return;
  if (state.phase === 'idle') {
    if (beginCharge(state)) sfx.soundClick();
    return;
  }
  if (state.phase === 'waiting' || state.phase === 'bite') {
    const result = strikeHook(state);
    if (result === 'hooked') { holding = false; sfx.soundHook(); sfx.soundSplash(true); }
    if (result === 'spooked') sfx.soundSplash();
  }
}

function releaseAction() {
  if (state.phase === 'charging') {
    releaseCast(state);
    sfx.soundCast();
  }
}

function startDay() {
  state.phase = 'idle';
  setMessage(state, 'Dawn at the harbour. Hold SPACE to cast!');
  sfx.soundGull();
}

function openPanel(panel) {
  if (state.phase === 'title' || state.phase === 'catch') return;
  if (state.phase !== 'idle' && state.phase !== 'panel') {
    setMessage(state, 'Finish this cast first!');
    return;
  }
  state.phase = 'panel';
  state.panel = panel;
  sfx.soundClick();
}

function closePanel() {
  state.panel = null;
  state.phase = 'idle';
  sfx.soundClick();
}

function cycleBait(dir) {
  const idx = BAITS.findIndex((b) => b.id === state.baitId);
  const next = BAITS[(idx + dir + BAITS.length) % BAITS.length];
  state.baitId = next.id;
  setMessage(state, `Bait: ${next.name} — ${next.note}`);
  sfx.soundClick();
}

function handleButton(id) {
  if (id === 'start') startDay();
  else if (id === 'close') closePanel();
  else if (id === 'map') openPanel('map');
  else if (id === 'log') openPanel('log');
  else if (id === 'shop') openPanel('shop');
  else if (id === 'sell') {
    const got = sellBasket(state);
    if (got > 0) { setMessage(state, `Sold the basket for ${got} coins!`); sfx.soundCoin(); }
  } else if (id === 'next-day') { startNextDay(state); setMessage(state, `Day ${state.day} — new market order posted.`); }
  else if (id.startsWith('spot:')) {
    state.spotId = id.slice(5);
    closePanel();
    const spot = SPOTS.find((s) => s.id === state.spotId);
    setMessage(state, `${spot.name}: ${spot.note}`);
  } else if (id.startsWith('bait:')) {
    state.baitId = id.slice(5);
    sfx.soundClick();
  } else if (id.startsWith('upgrade:')) {
    if (buyUpgrade(state, id.slice(8))) { sfx.soundCoin(); setMessage(state, 'Gear upgraded!'); }
  } else if (id.startsWith('bait-buy:')) {
    if (buyBait(state, id.slice(9))) sfx.soundCoin();
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = canvasPos(event);
  // Buttons first (topmost registered last wins).
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  holding = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (holding) releaseAction();
  holding = false;
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    holding = true;
    pressAction();
  } else if (key >= '1' && key <= '5') {
    if (state.phase === 'idle' || state.phase === 'panel') {
      state.spotId = SPOTS[Number(key) - 1].id;
      if (state.phase === 'panel') closePanel();
      setMessage(state, `${SPOTS[Number(key) - 1].name} — ${SPOTS[Number(key) - 1].note}`);
    }
  } else if (key === 'q') cycleBait(-1);
  else if (key === 'e') cycleBait(1);
  else if (key === 'l') state.panel === 'log' ? closePanel() : openPanel('log');
  else if (key === 'm' && state.phase !== 'title') {
    // M toggles market; Shift+M or the speaker key mutes. Keep both simple:
    if (event.shiftKey) toggleMute();
    else state.panel === 'shop' ? closePanel() : openPanel('shop');
  } else if (key === 'escape') { if (state.phase === 'panel') closePanel(); }
  else if (key === 's') openPanel('map');
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    if (holding) releaseAction();
    holding = false;
  }
});

function toggleMute() {
  state.muted = !state.muted;
  sfx.setMuted(state.muted);
  setMessage(state, state.muted ? 'Sound off' : 'Sound on');
}

// ---------- simulation step ----------

function step(dt) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  switch (state.phase) {
    case 'charging':
      updateCharge(state, dt);
      break;
    case 'flying':
      if (updateFlight(state, dt) === 'landed') sfx.soundSplash();
      break;
    case 'waiting':
      if (updateWaiting(state, dt) === 'bite') sfx.soundBite();
      break;
    case 'bite':
      updateBiteWindow(state, dt);
      break;
    case 'reeling': {
      const before = state.cast ? state.cast.tension : 0;
      const result = updateReeling(state, dt, holding);
      if (holding) {
        reelClickT -= dt;
        if (reelClickT <= 0) { sfx.soundReelClick(); reelClickT = 0.09; }
      }
      if (before <= 88 && state.cast && state.cast.tension > 88) sfx.soundStrain();
      if (result === 'caught') {
        const sp = speciesById(state.lastCatch.speciesId);
        sfx.soundCatch(sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary');
      }
      if (result === 'snapped') sfx.soundSnap();
      if (result === 'escaped') sfx.soundSplash(true);
      break;
    }
    default:
      break;
  }
}

function draw() {
  resetButtons();
  drawScene(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'catch') drawCatchCard(ctx, state);
  else if (state.phase === 'panel') {
    if (state.panel === 'map') drawSpotMap(ctx, state);
    else if (state.panel === 'log') drawLogbook(ctx, state);
    else if (state.panel === 'shop') drawShop(ctx, state);
    else if (state.panel === 'dayend') drawDayEnd(ctx, state);
  }
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!shot) step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated playthrough tests.
window.__tideledger = { state, pressAction, releaseAction, handleButton, step,
  setHolding: (v) => { holding = v; } };

// ---------- screenshot scenes (?shot=cover|bite|catch|shop) ----------
// Real game states, seeded rich so each screenshot shows a complete day:
// counters, basket, ledger, logbook and gear all populated.

function seedRichDay() {
  state.day = 2;
  state.coins = 486;
  state.caughtToday = 8;
  state.totalCaught = 31;
  state.earnedToday = 214;
  state.lifetimeEarned = 912;
  state.gear = { rod: 2, reel: 1, line: 2 };
  state.baitStock = { worm: Infinity, corn: 6, shrimp: 8, lure: 4 };
  state.basket = [
    { speciesId: 'snapper', sizeCm: 52, weightKg: 2.4, price: 96 },
    { speciesId: 'bream', sizeCm: 38, weightKg: 1.1, price: 34 },
    { speciesId: 'perch', sizeCm: 24, weightKg: 0.5, price: 21 },
    { speciesId: 'trout', sizeCm: 44, weightKg: 1.3, price: 58 },
    { speciesId: 'koi', sizeCm: 47, weightKg: 1.9, price: 112 },
  ];
  const seen = { sprat: [9, 17], mullet: [6, 39], perch: [5, 27], bream: [4, 44],
    catfish: [2, 68], trout: [3, 49], snapper: [2, 61], koi: [1, 47], eel: [1, 88] };
  for (const [id, [count, bestCm]] of Object.entries(seen)) state.log[id] = { count, bestCm };
  state.quest = { speciesId: 'snapper', need: 2, have: 1, reward: 164 };
  state.questDone = false;
  state.message = '';
  state.messageT = 0;
}

function setupShotScene(name) {
  seedRichDay();
  state.time = 12.4;
  if (name === 'cover') {
    // The big one on the line at dawn in the lagoon, tension high.
    state.spotId = 'lagoon';
    state.baitId = 'corn';
    state.clockMin = 7 * 60 + 20;
    state.phase = 'reeling';
    state.cast = {
      power: 62, accuracy: 0.95, bobberX: 0.73,
      fish: speciesById('aurum'), sizeCm: 76, progress: 44,
      tension: 74, strain: 0, fightT: 3.1, surge: 0.86,
    };
  } else if (name === 'bite') {
    state.spotId = 'coral';
    state.baitId = 'shrimp';
    state.clockMin = 10 * 60 + 10;
    state.phase = 'bite';
    state.cast = {
      power: 66, accuracy: 0.9, bobberX: 0.75,
      pendingSpecies: speciesById('snapper'), biteWindow: 0.7,
    };
  } else if (name === 'catch') {
    state.spotId = 'lagoon';
    state.baitId = 'corn';
    state.clockMin = 16 * 60 + 50;
    state.phase = 'catch';
    state.lastCatch = { speciesId: 'koi', sizeCm: 52, weightKg: 2.1, price: 128, isNew: true, isBest: true };
    state.basket.push(state.lastCatch);
    state.caughtToday = 9;
    state.log.koi = { count: 1, bestCm: 52 };
  } else if (name === 'shop') {
    state.spotId = 'pier';
    state.baitId = 'shrimp';
    state.clockMin = 17 * 60 + 20;
    state.phase = 'panel';
    state.panel = 'shop';
  } else if (name === 'map') {
    state.phase = 'panel';
    state.panel = 'map';
    state.clockMin = 9 * 60;
  } else if (name === 'log') {
    state.phase = 'panel';
    state.panel = 'log';
    state.clockMin = 12 * 60;
  } else if (name === 'title') {
    state.phase = 'title';
    state.clockMin = 6 * 60 + 40;
  }
}
