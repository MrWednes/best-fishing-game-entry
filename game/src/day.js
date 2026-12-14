// Stillwater — the day clock, the catch log, and the money.
// The day runs 06:00 to 18:00. The log is the record of the day: every fish
// with its time, size and value, and the total the day was worth. Coins are
// what the lakeside stand paid for the catch, and what the shop takes.

SW.Day = {
  day: 1,
  minutes: 360, // 06:00

  hour: function hour() {
    return this.minutes / 60;
  },

  clockText: function clockText() {
    const h = Math.floor(this.minutes / 60);
    const m = Math.floor(this.minutes % 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  },

  advance: function advance(mins) {
    this.minutes += mins;
  },

  isOver: function isOver() {
    return this.minutes >= 1080; // 18:00
  },

  nextDay: function nextDay() {
    this.day += 1;
    this.minutes = 360;
  },
};

SW.Log = {
  entries: [],

  add: function add(fish) {
    this.entries.push({
      time: SW.Day.clockText(),
      species: fish.species.name,
      len: fish.len,
      weight: fish.weight,
      value: fish.value,
    });
  },

  count: function count() {
    return this.entries.length;
  },

  totalValue: function totalValue() {
    return this.entries.reduce((sum, e) => sum + e.value, 0);
  },

  best: function best() {
    if (this.entries.length === 0) return null;
    return this.entries.reduce((a, b) => (b.value > a.value ? b : a));
  },

  clear: function clear() {
    this.entries = [];
  },
};

// The angler's purse. Fish are sold as they are landed.
SW.player = {
  coins: 0,
};

SW.daySummary = function daySummary() {
  return {
    day: SW.Day.day,
    count: SW.Log.count(),
    value: SW.Log.totalValue(),
    best: SW.Log.best(),
    coins: SW.player.coins,
  };
};
