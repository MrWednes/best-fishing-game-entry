// Stillwater — rods, lines and baits.
// Gear is the game's progression: coins from the day's catch buy tools that
// change how a cast plays. A rod sets how far you can cast and how hard you
// can reel; a line sets how much tension it takes to snap; a bait decides
// which species will even look at the hook.
SW.RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', cost: 0, cast: 0.6, reel: 1.0, desc: 'Short cast, gentle reel. It got you here.' },
  { id: 'glass', name: 'Fiberglass Rod', cost: 60, cast: 0.8, reel: 1.3, desc: 'Longer cast, stronger pull on the reel.' },
  { id: 'carbon', name: 'Carbon Pro', cost: 180, cast: 1.0, reel: 1.7, desc: 'The whole lake is in reach, and the reel means it.' },
];

SW.LINES = [
  { id: 'line6', name: '6 lb line', cost: 0, snap: 0.72, desc: 'Thin and lively. Big fish will part it.' },
  { id: 'line10', name: '10 lb line', cost: 40, snap: 0.85, desc: 'Room to argue with a bass.' },
  { id: 'line15', name: '15 lb line', cost: 90, snap: 1.0, desc: 'Catfish-proof, near enough.' },
];

SW.BAITS = [
  { id: 'worm', name: 'Worm', cost: 0, desc: 'Bluegill, perch and catfish cannot resist it.' },
  { id: 'minnow', name: 'Minnow', cost: 25, desc: 'Bass, perch and trout hunt it.' },
  { id: 'fly', name: 'Dry Fly', cost: 45, desc: 'Trout and bass rise to it on the surface.' },
];

// What the angler owns and has equipped. Rods and lines are bought once;
// baits are bought once and kept in the tackle box.
SW.gear = {
  rod: 'bamboo',
  line: 'line6',
  bait: 'worm',
  owned: {
    rod: ['bamboo'],
    line: ['line6'],
    bait: ['worm'],
  },
};

SW.catalog = function catalog(kind) {
  if (kind === 'rod') return SW.RODS;
  if (kind === 'line') return SW.LINES;
  return SW.BAITS;
};

SW.gearItem = function gearItem(kind, id) {
  return SW.catalog(kind).find(function (g) { return g.id === id; });
};

SW.owned = function owned(kind, id) {
  return SW.gear.owned[kind].includes(id);
};

// Buy an item with coins. Returns true when the purchase went through.
SW.buyGear = function buyGear(kind, id, coins) {
  const item = SW.gearItem(kind, id);
  if (!item || SW.owned(kind, id)) return { ok: false, coins };
  if (coins < item.cost) return { ok: false, coins };
  SW.gear.owned[kind].push(id);
  SW.gear[kind] = id;
  return { ok: true, coins: coins - item.cost };
};

SW.equipGear = function equipGear(kind, id) {
  if (!SW.owned(kind, id)) return false;
  SW.gear[kind] = id;
  return true;
};

SW.currentRod = function currentRod() {
  return SW.gearItem('rod', SW.gear.rod);
};

SW.currentLine = function currentLine() {
  return SW.gearItem('line', SW.gear.line);
};

SW.currentBait = function currentBait() {
  return SW.gearItem('bait', SW.gear.bait);
};
