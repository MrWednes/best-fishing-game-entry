// Stillwater — the fish of the lake.
// Each species carries its look, its size and value, what it eats, where it
// lives, when it feeds, and how it fights. These numbers are what makes each
// species play differently: a bluegill is a quick tug, a catfish is a long
// heavy pull, a trout runs in fast bursts and jumps.
SW.SPECIES = {
  bluegill: {
    id: 'bluegill',
    name: 'Bluegill',
    pattern: 'sunfish',
    body: '#5d8a4a',
    belly: '#e9c46a',
    accent: '#4361ee',
    minLen: 12, maxLen: 20,      // cm
    minW: 0.1, maxW: 0.4,        // kg
    minVal: 4, maxVal: 9,         // coins
    baits: ['worm'],
    spots: ['pads', 'dock'],
    hours: [[6, 18]],             // feeds all day
    fight: 0.35,                  // stamina / strength, 0..1
    nibbles: [1, 2],              // how many nibbles before the bite
    runSpeed: 60,
    jumpy: false,
  },
  perch: {
    id: 'perch',
    name: 'Yellow Perch',
    pattern: 'perch',
    body: '#a7c957',
    belly: '#f4d35e',
    accent: '#333d29',
    minLen: 15, maxLen: 28,
    minW: 0.2, maxW: 0.8,
    minVal: 6, maxVal: 14,
    baits: ['worm', 'minnow'],
    spots: ['pads', 'channel', 'dock'],
    hours: [[6, 11], [15, 18]],   // morning and evening
    fight: 0.5,
    nibbles: [1, 3],
    runSpeed: 90,
    jumpy: false,
  },
  bass: {
    id: 'bass',
    name: 'Largemouth Bass',
    pattern: 'bass',
    body: '#588157',
    belly: '#dad7cd',
    accent: '#1a2e1a',
    minLen: 25, maxLen: 55,
    minW: 0.5, maxW: 2.5,
    minVal: 15, maxVal: 35,
    baits: ['minnow', 'fly'],
    spots: ['pads', 'dock'],
    hours: [[6, 9], [16, 18]],    // dawn and dusk hunter
    fight: 0.8,
    nibbles: [1, 2],
    runSpeed: 150,
    jumpy: true,
  },
  trout: {
    id: 'trout',
    name: 'Rainbow Trout',
    pattern: 'trout',
    body: '#8d99ae',
    belly: '#edf2f4',
    accent: '#ef476f',
    minLen: 30, maxLen: 60,
    minW: 0.6, maxW: 3.0,
    minVal: 20, maxVal: 45,
    baits: ['fly', 'minnow'],
    spots: ['channel'],
    hours: [[6, 11]],             // cold morning water only
    fight: 0.9,
    nibbles: [2, 3],
    runSpeed: 190,
    jumpy: true,
  },
  catfish: {
    id: 'catfish',
    name: 'Channel Catfish',
    pattern: 'catfish',
    body: '#495057',
    belly: '#adb5bd',
    accent: '#212529',
    minLen: 35, maxLen: 80,
    minW: 1.0, maxW: 6.0,
    minVal: 25, maxVal: 60,
    baits: ['worm', 'minnow'],
    spots: ['channel', 'dock'],
    hours: [[15, 18]],            // comes out as the light fades
    fight: 1.0,
    nibbles: [2, 4],              // teases the bobber longest
    runSpeed: 110,
    jumpy: false,
  },
};

SW.SPECIES_LIST = Object.values(SW.SPECIES);

// Is this species feeding at this hour of the day (6..18)?
SW.isSpeciesActive = function isSpeciesActive(sp, hour) {
  return sp.hours.some(function (w) {
    return hour >= w[0] && hour < w[1];
  });
};

// Pick the species that bites at a spot, on a bait, at an hour. The spot's
// fish weights are the base; a species only counts when it eats the bait,
// lives at the spot, and is feeding now. Falls back to bluegill so a cast
// is never dead water.
SW.speciesAt = function speciesAt(spot, baitId, hour) {
  const weights = {};
  for (const id of Object.keys(spot.fish)) {
    const sp = SW.SPECIES[id];
    if (!sp.baits.includes(baitId)) continue;
    if (!sp.spots.includes(spot.id)) continue;
    if (!SW.isSpeciesActive(sp, hour)) continue;
    weights[id] = spot.fish[id];
  }
  const ids = Object.keys(weights);
  if (ids.length === 0) return SW.SPECIES.bluegill;
  return SW.SPECIES[SW.pickWeighted(weights)];
};

// Roll one fish of a species: length, weight and value all grow with the
// size fraction, weight fastest, so a big fish is worth real money.
SW.rollFish = function rollFish(sp) {
  const f = SW.rand(0.15, 1);
  const len = Math.round(SW.lerp(sp.minLen, sp.maxLen, f));
  const weight = SW.lerp(sp.minW, sp.maxW, f * f);
  const value = Math.max(1, Math.round(SW.lerp(sp.minVal, sp.maxVal, f)));
  return {
    species: sp,
    sizeFrac: f,
    len,
    weight: Math.round(weight * 100) / 100,
    value,
  };
};
