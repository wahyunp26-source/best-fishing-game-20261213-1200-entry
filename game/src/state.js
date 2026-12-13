// state.js — one game state object: the day, the basket, the gear, the ledger.
// Pure data plus small helpers; engine.js changes it, render.js only reads it.

import { DAY_START_MIN } from './spots.js';
import { SPECIES } from './species.js';

// Deterministic RNG so screenshot scenes and tests are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GEAR_TRACKS = [
  { id:'rod',  name:'Rod',  tiers:['Bamboo Rod','Cork Rod','Carbon Rod','Tideledger Pro'],
    costs:[0, 90, 240, 520], note:'Wider sweet spot, faster reeling.' },
  { id:'reel', name:'Reel', tiers:['Wooden Spool','Brass Reel','Smooth Drag','Harbour Master'],
    costs:[0, 80, 220, 480], note:'Tension falls faster easing off.' },
  { id:'line', name:'Line', tiers:['Twine','Nylon Line','Braided Line','Aurum Thread'],
    costs:[0, 70, 200, 450], note:'More strain before the line snaps.' },
];

export function createGame(seed = 20261213) {
  return {
    rng: makeRng(seed),
    phase: 'title',           // title | idle | charging | flying | waiting | bite | reeling | catch | panel
    panel: null,              // null | 'map' | 'log' | 'shop' | 'dayend'
    day: 1,
    clockMin: DAY_START_MIN,
    coins: 60,
    spotId: 'pier',
    baitId: 'worm',
    baitStock: { worm: Infinity, corn: 3, shrimp: 3, lure: 1 },
    gear: { rod: 0, reel: 0, line: 0 },
    basket: [],               // today's unsold catches {speciesId,sizeCm,weightKg,price}
    caughtToday: 0,
    earnedToday: 0,           // coins from selling today
    totalCaught: 0,
    lifetimeEarned: 0,
    log: {},                  // speciesId -> {count, bestCm}
    quest: null,
    questDone: false,
    cast: null,               // live cast/reel data while fishing
    lastCatch: null,
    message: '',
    messageT: 0,
    muted: false,
    time: 0,                  // animation clock, seconds
  };
}

export function basketValue(state) {
  return state.basket.reduce((sum, c) => sum + c.price, 0);
}

export function dayValue(state) {
  return state.earnedToday + basketValue(state);
}

export function speciesSeenCount(state) {
  return SPECIES.filter((s) => state.log[s.id] && state.log[s.id].count > 0).length;
}

export function clockLabel(clockMin) {
  const h = Math.floor(clockMin / 60);
  const m = Math.floor(clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function gearName(trackId, tier) {
  const track = GEAR_TRACKS.find((g) => g.id === trackId);
  return track ? track.tiers[tier] : '';
}

export function setMessage(state, text) {
  state.message = text;
  state.messageT = 3.2;
}
