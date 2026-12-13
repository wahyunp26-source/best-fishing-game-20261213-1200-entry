// engine.js — the fishing itself: choosing what bites, casting, the bite,
// reading the fish on the line, and the market economy. No DOM, no drawing:
// a bot can play a whole day through these functions alone.

import { SPECIES, speciesById, priceForCatch, weightForCatch } from './species.js';
import { spotById, baitById, timeOfDay, DAY_START_MIN, DAY_END_MIN, MINUTES_PER_CAST } from './spots.js';
import { GEAR_TRACKS, basketValue, setMessage } from './state.js';

// ---------- what bites ----------

// Weight every species by spot, time of day, bait and cast accuracy.
export function biteWeights(state, accuracy) {
  const tod = timeOfDay(state.clockMin);
  return SPECIES.map((sp) => {
    if (!sp.spots.includes(state.spotId)) return { sp, w: 0 };
    let w = { common: 10, uncommon: 5.5, rare: 2.6, epic: 1.1, legendary: 0.35 }[sp.rarity];
    if (sp.times.includes(tod)) w *= 2.4; else w *= 0.35;
    if (sp.bait.includes(state.baitId)) w *= 2.6; else w *= 0.4;
    // A cast that lands in the sweet ring reaches the better fish.
    if (accuracy > 0.75 && (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary')) w *= 2.2;
    if (accuracy < 0.35) w *= sp.rarity === 'common' ? 1.6 : 0.5;
    return { sp, w };
  }).filter((e) => e.w > 0);
}

export function pickSpecies(state, accuracy) {
  const pool = biteWeights(state, accuracy);
  const total = pool.reduce((s, e) => s + e.w, 0);
  let roll = state.rng() * total;
  for (const e of pool) { roll -= e.w; if (roll <= 0) return e.sp; }
  return pool[pool.length - 1].sp;
}

export function rollSize(state, species, accuracy) {
  const [lo, hi] = species.sizeCm;
  // Skew small; a sweet cast and good bait shift the roll up.
  const r = Math.pow(state.rng(), 1.35 - accuracy * 0.45);
  return Math.round((lo + r * (hi - lo)) * 10) / 10;
}

// ---------- casting ----------

export function castAccuracy(state, power) {
  const [lo, hi] = spotById(state.spotId).sweetPower;
  const widen = state.gear.rod * 4; // better rod, wider sweet ring
  if (power >= lo - widen && power <= hi + widen) {
    const mid = (lo + hi) / 2;
    return 1 - Math.abs(power - mid) / ((hi - lo) / 2 + widen) * 0.35;
  }
  const dist = power < lo ? lo - power : power - hi;
  return Math.max(0.05, 0.65 - dist / 70);
}

export function beginCharge(state) {
  if (state.phase !== 'idle') return false;
  if (state.baitStock[state.baitId] <= 0) {
    setMessage(state, `Out of ${baitById(state.baitId).name} — pick another bait or visit the market.`);
    return false;
  }
  state.phase = 'charging';
  state.cast = { power: 0, dir: 1 };
  return true;
}

export function updateCharge(state, dt) {
  const c = state.cast;
  c.power += c.dir * dt * 95;
  if (c.power >= 100) { c.power = 100; c.dir = -1; }
  if (c.power <= 0) { c.power = 0; c.dir = 1; }
}

export function releaseCast(state) {
  const c = state.cast;
  c.accuracy = castAccuracy(state, c.power);
  c.bobberX = 0.42 + (c.power / 100) * 0.5;   // fraction across the water
  c.flyT = 0;
  if (state.baitStock[state.baitId] !== Infinity) state.baitStock[state.baitId] -= 1;
  state.phase = 'flying';
  state.clockMin += MINUTES_PER_CAST;
  return c;
}

export function updateFlight(state, dt) {
  const c = state.cast;
  c.flyT += dt * 1.7;
  if (c.flyT >= 1) {
    state.phase = 'waiting';
    // Good bait and the right hour bring the bite sooner.
    const tod = timeOfDay(state.clockMin);
    const sp = pickSpecies(state, c.accuracy);
    c.pendingSpecies = sp;
    const keen = sp.times.includes(tod) && sp.bait.includes(state.baitId);
    c.biteIn = (keen ? 0.9 : 1.8) + state.rng() * 2.4;
    c.nibbles = 0;
    return 'landed';
  }
  return null;
}

// ---------- the bite ----------

export function updateWaiting(state, dt) {
  const c = state.cast;
  c.biteIn -= dt;
  if (c.biteIn <= 0 && state.phase === 'waiting') {
    state.phase = 'bite';
    c.biteWindow = 0.85 + state.gear.rod * 0.12; // better rod, longer to react
    return 'bite';
  }
  return null;
}

export function strikeHook(state) {
  if (state.phase === 'waiting') {
    // Struck at a nibble: the fish spooks.
    state.phase = 'idle';
    state.cast = null;
    setMessage(state, 'Too soon! You struck at a nibble and spooked it.');
    return 'spooked';
  }
  if (state.phase !== 'bite') return null;
  const sp = state.cast.pendingSpecies;
  state.cast.fish = sp;
  state.cast.sizeCm = rollSize(state, sp, state.cast.accuracy);
  state.cast.progress = 16;          // 0 = escaped, 100 = landed
  state.cast.tension = 30;
  state.cast.strain = 0;
  state.cast.fightT = state.rng() * 10;
  state.cast.surge = 0;
  state.phase = 'reeling';
  return 'hooked';
}

export function updateBiteWindow(state, dt) {
  const c = state.cast;
  c.biteWindow -= dt;
  if (c.biteWindow <= 0) {
    state.phase = 'idle';
    state.cast = null;
    setMessage(state, 'It took the bait and left. Watch for the ! and strike fast.');
    return 'missed';
  }
  return null;
}

// ---------- reading the fish ----------

// Surge 0..1: how hard the fish is pulling right now. Each fight style has a
// rhythm the player learns to read — ease off on the surge, reel in the lull.
export function surgeAt(fight, t, strength) {
  let s;
  switch (fight) {
    case 'runner':   s = 0.55 + 0.45 * Math.sin(t * 0.9); break;
    case 'diver':    s = Math.pow(Math.max(0, Math.sin(t * 1.6)), 2); break;
    case 'jumper':   s = Math.pow(Math.max(0, Math.sin(t * 2.3 + 1.2)), 3) * 1.15; break;
    case 'thrasher': s = 0.5 + 0.5 * Math.sin(t * 5.2) * Math.sin(t * 1.3); break;
    default:         s = 0.45 + 0.3 * Math.sin(t * 1.4); // steady
  }
  return Math.max(0, Math.min(1.25, s * (0.55 + strength * 0.55)));
}

export function updateReeling(state, dt, holding) {
  const c = state.cast;
  const sp = c.fish;
  c.fightT += dt;
  c.surge = surgeAt(sp.fight, c.fightT, sp.strength);
  const rodBonus = 1 + state.gear.rod * 0.16;
  const reelBonus = 1 + state.gear.reel * 0.35;
  const lineLimit = 92 + state.gear.line * 3;

  if (holding) {
    // Reeling against a surge spikes tension; reeling in a lull gains line.
    c.tension += dt * (16 + c.surge * 46) * (1.15 - state.gear.reel * 0.1);
    c.progress += dt * 13 * rodBonus * Math.max(0.12, 1.15 - c.surge);
  } else {
    c.tension -= dt * 42 * reelBonus;
    c.progress -= dt * (2.2 + c.surge * 5.5) * sp.strength;
  }
  c.tension = Math.max(0, Math.min(115, c.tension));
  c.progress = Math.max(0, Math.min(100, c.progress));

  if (c.tension > lineLimit) {
    c.strain += dt;
    if (c.strain > 1.1) {
      state.phase = 'idle';
      state.cast = null;
      setMessage(state, `SNAP! The ${sp.name} broke your line. Ease off when it surges.`);
      return 'snapped';
    }
  } else {
    c.strain = Math.max(0, c.strain - dt * 2);
  }
  if (c.progress <= 0) {
    state.phase = 'idle';
    state.cast = null;
    setMessage(state, `The ${sp.name} shook the hook and slipped away.`);
    return 'escaped';
  }
  if (c.progress >= 100) return landCatch(state);
  return null;
}

export function landCatch(state) {
  const c = state.cast;
  const sp = c.fish;
  const caught = {
    speciesId: sp.id,
    sizeCm: c.sizeCm,
    weightKg: weightForCatch(sp, c.sizeCm),
    price: priceForCatch(sp, c.sizeCm),
    isNew: !state.log[sp.id],
    isBest: !state.log[sp.id] || c.sizeCm > state.log[sp.id].bestCm,
  };
  state.basket.push(caught);
  state.caughtToday += 1;
  state.totalCaught += 1;
  const entry = state.log[sp.id] || { count: 0, bestCm: 0 };
  entry.count += 1;
  entry.bestCm = Math.max(entry.bestCm, c.sizeCm);
  state.log[sp.id] = entry;
  state.lastCatch = caught;
  state.cast = null;
  state.phase = 'catch';
  checkQuest(state);
  return 'caught';
}

export function dismissCatch(state) {
  if (state.clockMin >= DAY_END_MIN) {
    state.phase = 'panel';
    state.panel = 'dayend';
  } else {
    state.phase = 'idle';
  }
}

// ---------- market & gear ----------

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) return 0;
  state.coins += value;
  state.earnedToday += value;
  state.lifetimeEarned += value;
  state.basket = [];
  return value;
}

export function buyUpgrade(state, trackId) {
  const track = GEAR_TRACKS.find((g) => g.id === trackId);
  const tier = state.gear[trackId];
  if (!track || tier >= 3) return false;
  const cost = track.costs[tier + 1];
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.gear[trackId] += 1;
  return true;
}

export function buyBait(state, baitId, qty = 5) {
  const bait = baitById(baitId);
  const cost = bait.price * qty;
  if (bait.price === 0 || state.coins < cost) return false;
  state.coins -= cost;
  state.baitStock[baitId] += qty;
  return true;
}

// ---------- the day & the market order ----------

export function newQuest(state) {
  const pool = SPECIES.filter((s) => s.rarity === 'common' || s.rarity === 'uncommon' || s.rarity === 'rare');
  const sp = pool[Math.floor(state.rng() * pool.length)];
  const need = sp.rarity === 'rare' ? 1 : 2;
  state.quest = { speciesId: sp.id, need, have: 0, reward: sp.basePrice * need + 40 };
  state.questDone = false;
  return state.quest;
}

export function checkQuest(state) {
  if (!state.quest || state.questDone) return;
  const q = state.quest;
  if (state.lastCatch && state.lastCatch.speciesId === q.speciesId) q.have += 1;
  if (q.have >= q.need) {
    state.questDone = true;
    state.coins += q.reward;
    setMessage(state, `Market order complete! +${q.reward} coins.`);
  }
}

export function startNextDay(state) {
  sellBasket(state);
  state.day += 1;
  state.clockMin = DAY_START_MIN;
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.panel = null;
  state.phase = 'idle';
  newQuest(state);
}

export function questLabel(state) {
  if (!state.quest) return '';
  const sp = speciesById(state.quest.speciesId);
  return state.questDone
    ? `Order done: ${state.quest.need}× ${sp.name} ✓`
    : `Order ${state.quest.have}/${state.quest.need} ${sp.name} · ${state.quest.reward}c`;
}
