// Stillwater — the three places you can fish from.
// A spot sets which fish can bite, how the water looks, where the bobber
// lands, and when the fishing is best (prime hours double the bite rate).
SW.SPOTS = {
  pads: {
    id: 'pads',
    name: 'Lily Pads',
    key: '1',
    depth: 'Shallow · weedy',
    flavor: 'Bluegill and perch everywhere; a bass patrols the weed edge at dawn.',
    fish: { bluegill: 5, perch: 3, bass: 2 },
    prime: [6, 9],
    bobberX: [430, 780],
    water: '#2e6f5e',
    scenery: 'pads',
  },
  channel: {
    id: 'channel',
    name: 'Deep Channel',
    key: '2',
    depth: 'Deep · cold',
    flavor: 'The old riverbed. Trout hold in the current; catfish own the dark below.',
    fish: { trout: 4, catfish: 3, perch: 2 },
    prime: [6, 10],
    bobberX: [480, 820],
    water: '#274c77',
    scenery: 'channel',
  },
  dock: {
    id: 'dock',
    name: 'Old Dock',
    key: '3',
    depth: 'Medium · shaded',
    flavor: 'Shade under the planks at noon, and everything wakes up at dusk.',
    fish: { bass: 3, catfish: 3, bluegill: 3 },
    prime: [16, 18],
    bobberX: [430, 760],
    water: '#2f6f6a',
    scenery: 'dock',
  },
};

SW.SPOT_LIST = [SW.SPOTS.pads, SW.SPOTS.channel, SW.SPOTS.dock];

// Is the spot in its prime window at this hour?
SW.isSpotPrime = function isSpotPrime(spot, hour) {
  return hour >= spot.prime[0] && hour < spot.prime[1];
};
