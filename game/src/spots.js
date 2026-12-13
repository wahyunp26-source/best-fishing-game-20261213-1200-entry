// spots.js — five fishing spots around the harbour, five times of day, four baits.
// Spot + time + bait together decide what bites: that is the depth of the game.

export const SPOTS = [
  { id:'pier', name:'Dawn Pier', depth:'Shallow · 3 m', sweetPower:[28, 62],
    sky:['#ffe3ae','#fff6df'], water:['#57c8dc','#1d8fb8'], prop:'pier',
    note:'Sprats at sunrise, koi if you are lucky.' },
  { id:'coral', name:'Coral Shelf', depth:'Reef · 9 m', sweetPower:[45, 78],
    sky:['#bfeaff','#eafcff'], water:['#3fd0c9','#1285a8'], prop:'coral',
    note:'Perch, snapper and the Old Grouper below.' },
  { id:'mouth', name:'River Mouth', depth:'Brackish · 6 m', sweetPower:[35, 70],
    sky:['#d8f3c5','#f4ffe8'], water:['#63c98e','#1e8f6e'], prop:'reeds',
    note:'Catfish at dusk, glass trout at dawn.' },
  { id:'boat', name:'Open Boat', depth:'Deep · 24 m', sweetPower:[58, 92],
    sky:['#aee3ff','#e8f7ff'], water:['#2f9fd8','#0b5f9e'], prop:'boat',
    note:'Tuna and the Dawn Marlin run out here.' },
  { id:'lagoon', name:'Deep Lagoon', depth:'Still · 14 m', sweetPower:[40, 74],
    sky:['#ffd9ec','#fff3e0'], water:['#4fc3e8','#1668b4'], prop:'lagoon',
    note:'Moon rays, ribbon eels, the Aurum Carp.' },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// The harbour day runs 06:00 to 19:30. Each cast moves the clock on.
export const DAY_START_MIN = 6 * 60;
export const DAY_END_MIN = 19 * 60 + 30;
export const MINUTES_PER_CAST = 32;

export function timeOfDay(clockMin) {
  if (clockMin < 8 * 60) return 'dawn';
  if (clockMin < 11 * 60 + 30) return 'morning';
  if (clockMin < 15 * 60 + 30) return 'midday';
  if (clockMin < 18 * 60) return 'golden';
  return 'dusk';
}

export const TIME_LABEL = {
  dawn: 'Dawn', morning: 'Morning', midday: 'Midday', golden: 'Golden hour', dusk: 'Dusk',
};

// Sky tint per time of day — the whole scene warms as the day closes.
export const TIME_SKY = {
  dawn:    { top:'#ffb877', mid:'#ffe3ae', sun:'#fff3b0', sunY:0.72 },
  morning: { top:'#7fd0ff', mid:'#dff6ff', sun:'#fffbe0', sunY:0.34 },
  midday:  { top:'#4db8ff', mid:'#c9f0ff', sun:'#ffffff', sunY:0.16 },
  golden:  { top:'#ffab5e', mid:'#ffe0b3', sun:'#ffe9a3', sunY:0.62 },
  dusk:    { top:'#8a7fd6', mid:'#ffb3c8', sun:'#ffd6a5', sunY:0.84 },
};

export const BAITS = [
  { id:'worm',   name:'Garden Worm',  icon:'worm',   price:0,  note:'Free forever. Honest harbour bait.' },
  { id:'corn',   name:'Golden Corn',  icon:'corn',   price:4,  note:'Koi and carp cannot resist it.' },
  { id:'shrimp', name:'Reef Shrimp',  icon:'shrimp', price:7,  note:'Reef fish strike fast and hard.' },
  { id:'lure',   name:'Glow Lure',    icon:'lure',   price:12, note:'Trout, tuna, marlin. Big-fish bait.' },
];

export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}
