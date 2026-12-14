// Stillwater — seeded random numbers and small math helpers.
// Every random choice in the game goes through these, so a ?seed= value
// replays the same lake. SW is the shared namespace every file adds to.
const SW = {};

SW.TAU = Math.PI * 2;

// mulberry32: a small fast seeded generator. The seed is a 32-bit integer.
SW.mulberry32 = function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// The game's random source. main.js reseeds it from ?seed= when present.
SW.rng = SW.mulberry32((Math.random() * 0xffffffff) >>> 0);

SW.seedRandom = function seedRandom(seed) {
  SW.rng = SW.mulberry32(seed >>> 0);
};

SW.random = function random() {
  return SW.rng();
};

SW.rand = function rand(min, max) {
  return min + SW.rng() * (max - min);
};

SW.randInt = function randInt(min, max) {
  return Math.floor(SW.rand(min, max + 1));
};

SW.pick = function pick(list) {
  return list[Math.floor(SW.rng() * list.length)];
};

// Pick a key from an object of { key: weight } by weight.
SW.pickWeighted = function pickWeighted(weights) {
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let roll = SW.rng() * total;
  for (const key of Object.keys(weights)) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
};

SW.chance = function chance(p) {
  return SW.rng() < p;
};

SW.clamp = function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
};

SW.lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};

// Smooth ease in-out, 0..1 to 0..1.
SW.smooth = function smooth(t) {
  const x = SW.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
