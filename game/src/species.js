// species.js — the fourteen fish of Tideledger harbour: looks, homes, value, fight style.
// Every species is drawn from these parameters, so a fish on the line looks like itself.

export const RARITY = {
  common:   { label: 'Common',   stars: 1, color: '#7a8b99' },
  uncommon: { label: 'Uncommon', stars: 2, color: '#2e9e6b' },
  rare:     { label: 'Rare',     stars: 3, color: '#2470c9' },
  epic:     { label: 'Epic',     stars: 4, color: '#8b46c7' },
  legendary:{ label: 'Legendary',stars: 5, color: '#e08a00' },
};

// fight: how the fish behaves on the line — the player reads this rhythm while reeling.
//   steady  even pull        runner  long hard surges away
//   diver   dives in pulses  jumper  bursts upward, slack then snap
//   thrasher fast wild shakes, tension spikes
export const SPECIES = [
  { id:'sprat', name:'Sun Sprat', rarity:'common', spots:['pier','mouth'], times:['dawn','morning','midday'],
    sizeCm:[9,18], basePrice:6, strength:0.35, fight:'steady', bait:['worm','corn'],
    body:'#f2b84b', belly:'#fff3d6', fin:'#e07b2a', pattern:'stripe', shape:'slim',
    blurb:'A harbour dawn regular. Sells by the bucket.' },
  { id:'mullet', name:'Harbour Mullet', rarity:'common', spots:['pier','mouth','boat'], times:['morning','midday','golden'],
    sizeCm:[22,42], basePrice:14, strength:0.5, fight:'runner', bait:['worm','corn'],
    body:'#8fb6c9', belly:'#eef7fa', fin:'#4e7d99', pattern:'scale', shape:'round',
    blurb:'Strong for its size; bolts for the pilings.' },
  { id:'perch', name:'Coral Perch', rarity:'common', spots:['coral','lagoon'], times:['morning','midday'],
    sizeCm:[14,28], basePrice:16, strength:0.45, fight:'diver', bait:['shrimp','worm'],
    body:'#ff8a5c', belly:'#ffe3c2', fin:'#d94f30', pattern:'band', shape:'round',
    blurb:'Lives in the coral heads, dives straight back in.' },
  { id:'bream', name:'Silver Bream', rarity:'uncommon', spots:['pier','boat','lagoon'], times:['dawn','golden','dusk'],
    sizeCm:[24,46], basePrice:26, strength:0.6, fight:'steady', bait:['shrimp','worm'],
    body:'#c9d8e2', belly:'#ffffff', fin:'#7d99ad', pattern:'scale', shape:'deep',
    blurb:'A flat silver coin of a fish. Chefs love it.' },
  { id:'catfish', name:'Mud Catfish', rarity:'uncommon', spots:['mouth'], times:['golden','dusk'],
    sizeCm:[35,75], basePrice:34, strength:0.75, fight:'diver', bait:['worm','shrimp'],
    body:'#6b7f5e', belly:'#d9e2c8', fin:'#43543a', pattern:'spot', shape:'long', whiskers:true,
    blurb:'Whiskered bottom-dweller of the river mouth.' },
  { id:'trout', name:'Glass Trout', rarity:'uncommon', spots:['mouth','lagoon'], times:['dawn','morning'],
    sizeCm:[26,52], basePrice:38, strength:0.7, fight:'jumper', bait:['lure','shrimp'],
    body:'#7fd4c1', belly:'#eafff8', fin:'#2a9d8f', pattern:'spot', shape:'slim',
    blurb:'Leaps clear of the water, glittering.' },
  { id:'snapper', name:'Ember Snapper', rarity:'rare', spots:['coral','boat'], times:['midday','golden'],
    sizeCm:[34,68], basePrice:62, strength:0.85, fight:'runner', bait:['shrimp','lure'],
    body:'#e64533', belly:'#ffd9c9', fin:'#a81f12', pattern:'band', shape:'deep',
    blurb:'Reef royalty. Runs hard and does not stop.' },
  { id:'eel', name:'Ribbon Eel', rarity:'rare', spots:['lagoon','coral'], times:['dusk','golden'],
    sizeCm:[55,110], basePrice:70, strength:0.8, fight:'thrasher', bait:['shrimp','worm'],
    body:'#3aa655', belly:'#d2f2c0', fin:'#1e6b34', pattern:'stripe', shape:'eel',
    blurb:'A green ribbon that ties itself in knots.' },
  { id:'koi', name:'Lantern Koi', rarity:'rare', spots:['lagoon','pier'], times:['dawn','dusk'],
    sizeCm:[30,60], basePrice:84, strength:0.65, fight:'jumper', bait:['corn','worm'],
    body:'#fff6ea', belly:'#ffffff', fin:'#ff9e57', pattern:'patch', shape:'round',
    blurb:'Orange lantern patches on porcelain white.' },
  { id:'tuna', name:'Comet Tuna', rarity:'epic', spots:['boat'], times:['morning','midday'],
    sizeCm:[70,140], basePrice:130, strength:1.15, fight:'runner', bait:['lure','shrimp'],
    body:'#2456a6', belly:'#dbeafe', fin:'#f2b84b', pattern:'stripe', shape:'torpedo',
    blurb:'Open-water speedster. Hold on tight.' },
  { id:'ray', name:'Moon Ray', rarity:'epic', spots:['lagoon','boat'], times:['golden','dusk'],
    sizeCm:[60,120], basePrice:145, strength:1.05, fight:'diver', bait:['shrimp','lure'],
    body:'#7c6bd9', belly:'#e6e1ff', fin:'#4c3fa3', pattern:'spot', shape:'ray',
    blurb:'Flies underwater on violet wings.' },
  { id:'grouper', name:'Old Grouper', rarity:'epic', spots:['coral'], times:['midday','golden'],
    sizeCm:[55,105], basePrice:160, strength:1.2, fight:'diver', bait:['shrimp','lure'],
    body:'#9c6642', belly:'#e8d3b5', fin:'#6b4226', pattern:'patch', shape:'deep',
    blurb:'The reef landlord. Pure stubborn weight.' },
  { id:'marlin', name:'Dawn Marlin', rarity:'legendary', spots:['boat'], times:['dawn','golden'],
    sizeCm:[150,260], basePrice:320, strength:1.45, fight:'jumper', bait:['lure'],
    body:'#1d4ed8', belly:'#e0f2fe', fin:'#f59e0b', pattern:'stripe', shape:'bill',
    blurb:'A blue spear at sunrise. The harbour legend.' },
  { id:'aurum', name:'Aurum Carp', rarity:'legendary', spots:['lagoon','pier'], times:['dawn','dusk'],
    sizeCm:[45,90], basePrice:380, strength:1.0, fight:'thrasher', bait:['corn'],
    body:'#f7c948', belly:'#fff7d6', fin:'#de911d', pattern:'scale', shape:'round', crown:true,
    blurb:'Solid gold, crown fin and all. One in a season.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Price grows with size: a trophy of a common fish can out-earn a small rare one.
export function priceForCatch(species, sizeCm) {
  const [lo, hi] = species.sizeCm;
  const t = Math.max(0, Math.min(1, (sizeCm - lo) / (hi - lo)));
  return Math.round(species.basePrice * (0.7 + t * 1.1));
}

export function weightForCatch(species, sizeCm) {
  const bulk = { slim:0.008, round:0.016, deep:0.022, long:0.012, eel:0.006,
                 torpedo:0.02, ray:0.014, bill:0.011 }[species.shape] || 0.014;
  return Math.round(bulk * Math.pow(sizeCm, 2.6) / 10) / 100; // kg, two decimals-ish
}
