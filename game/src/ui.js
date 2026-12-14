// Stillwater — the interface around the water.
// All DOM lives here: the top bar, the spot tabs, the catch-log sidebar, the
// shop, the catch card, the day summary, the title screen and toasts. The
// canvas scene stays in lake.js and game.js; this file only reads game state
// and calls back into SW.Game.
SW.UI = {
  el: function el(id) {
    return document.getElementById(id);
  },

  // Build the static chrome once: spot tabs and top-bar buttons.
  build: function build() {
    const spots = this.el('spots');
    spots.innerHTML = '';
    for (const spot of SW.SPOT_LIST) {
      const b = document.createElement('button');
      b.className = 'spot-tab';
      b.id = 'spot-' + spot.id;
      b.innerHTML = '<b>' + spot.name + '</b><span>' + spot.depth + '</span>';
      b.addEventListener('click', function () {
        SW.Game.chooseSpot(spot.id);
      });
      spots.appendChild(b);
    }
    this.el('shopBtn').addEventListener('click', function () {
      SW.Game.openShop();
    });
    this.el('soundBtn').addEventListener('click', function () {
      const muted = SW.Sound.toggleMute();
      SW.UI.el('soundBtn').textContent = muted ? 'Sound: Off (M)' : 'Sound: On (M)';
    });
    this.el('helpBtn').addEventListener('click', function () {
      SW.Game.showTitle(false);
    });
    this.updateTopbar();
    this.updateLog();
  },

  markSpot: function markSpot(spotId) {
    for (const spot of SW.SPOT_LIST) {
      const b = this.el('spot-' + spot.id);
      if (b) b.classList.toggle('active', spot.id === spotId);
    }
  },

  updateTopbar: function updateTopbar() {
    this.el('clock').textContent =
      'Day ' + SW.Day.day + ' · ' + SW.Day.clockText();
    this.el('coins').textContent = 'Coins ' + SW.player.coins;
    this.el('creel').textContent = 'Creel ' + SW.Log.count();
    this.el('gear').textContent =
      SW.currentRod().name + ' · ' + SW.currentLine().name + ' · ' + SW.currentBait().name;
  },

  // The sidebar: today's catch, one line each, newest first, with the total
  // the day was worth at the foot.
  updateLog: function updateLog() {
    const list = this.el('logList');
    list.innerHTML = '';
    if (SW.Log.entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'log-empty';
      empty.textContent = 'Nothing in the creel yet. Cast a line.';
      list.appendChild(empty);
    }
    const entries = SW.Log.entries.slice().reverse();
    for (const e of entries) {
      const row = document.createElement('div');
      row.className = 'log-row';
      row.innerHTML =
        '<span class="log-time">' + e.time + '</span>' +
        '<span class="log-fish">' + e.species + '</span>' +
        '<span class="log-size">' + e.len + ' cm · ' + e.weight.toFixed(2) + ' kg</span>' +
        '<span class="log-val">+' + e.value + '</span>';
      list.appendChild(row);
    }
    this.el('logTotal').textContent =
      'Day total: ' + SW.Log.count() + ' fish · ' + SW.Log.totalValue() + ' coins';
  },

  _toastTimer: null,

  toast: function toast(text, ms) {
    const t = this.el('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      t.classList.remove('show');
    }, ms || 2600);
  },

  showModal: function showModal(html) {
    const m = this.el('modal');
    m.innerHTML = html;
    m.classList.add('show');
  },

  hideModal: function hideModal() {
    const m = this.el('modal');
    m.classList.remove('show');
    m.innerHTML = '';
  },

  modalOpen: function modalOpen() {
    return this.el('modal').classList.contains('show');
  },

  // Title screen: the pitch, the keys, and the start button.
  showTitle: function showTitle(onStart) {
    this.showModal(
      '<div class="panel title-panel">' +
        '<h1>STILLWATER</h1>' +
        '<p class="tagline">One day on the lake. Dawn to dusk, rod in hand.</p>' +
        '<div class="howto">' +
        '<p><b>Pick a spot</b> — Lily Pads, Deep Channel or Old Dock. Fish live in different water at different hours.</p>' +
        '<p><b>Cast</b> — click the water, click again to set the power.</p>' +
        '<p><b>Read the bobber</b> — nibbles are small dips. Strike only when it plunges under.</p>' +
        '<p><b>Fight</b> — hold to reel, ease off when the fish runs. Red line means it is about to snap.</p>' +
        '<p><b>Sell and upgrade</b> — every catch pays coins. The shop sells longer rods, stronger line and new baits.</p>' +
        '</div>' +
        '<button id="startBtn" class="big-btn">Start fishing</button>' +
        '<p class="keys">Space cast / hook / reel &nbsp;·&nbsp; 1–3 spots &nbsp;·&nbsp; B bait &nbsp;·&nbsp; S shop &nbsp;·&nbsp; M sound &nbsp;·&nbsp; Esc pause</p>' +
        '</div>'
    );
    this.el('startBtn').addEventListener('click', function () {
      SW.UI.hideModal();
      if (onStart) onStart();
    });
  },

  // The shop: three rows of gear. Buying spends coins and equips at once;
  // owned gear can be equipped for free.
  showShop: function showShop() {
    const coins = SW.player.coins;
    let html = '<div class="panel shop-panel"><h2>Lakeside Shop</h2>' +
      '<p class="shop-coins">Coins: <b>' + coins + '</b> — earned from today\'s catch.</p>';
    const kinds = [
      ['rod', 'Rods — cast further, reel harder'],
      ['line', 'Lines — hold more tension before they snap'],
      ['bait', 'Baits — decide which fish will bite'],
    ];
    for (const [kind, label] of kinds) {
      html += '<h3>' + label + '</h3>';
      for (const item of SW.catalog(kind)) {
        const has = SW.owned(kind, item.id);
        const equipped = SW.gear[kind] === item.id;
        const btn = equipped
          ? '<span class="equipped">Equipped</span>'
          : has
            ? '<button data-kind="' + kind + '" data-id="' + item.id + '" data-act="equip">Equip</button>'
            : '<button data-kind="' + kind + '" data-id="' + item.id + '" data-act="buy"' +
              (coins < item.cost ? ' disabled' : '') + '>Buy · ' + item.cost + ' coins</button>';
        html += '<div class="shop-row"><div><b>' + item.name + '</b><span>' + item.desc + '</span></div>' + btn + '</div>';
      }
    }
    html += '<button id="shopClose" class="big-btn">Back to the water</button></div>';
    this.showModal(html);
    this.el('shopClose').addEventListener('click', function () {
      SW.UI.hideModal();
      SW.Game.closeShop();
    });
    const buttons = this.el('modal').querySelectorAll('button[data-act]');
    for (const b of buttons) {
      b.addEventListener('click', function () {
        const kind = b.getAttribute('data-kind');
        const id = b.getAttribute('data-id');
        const act = b.getAttribute('data-act');
        if (act === 'buy') {
          const res = SW.buyGear(kind, id, SW.player.coins);
          if (res.ok) {
            SW.player.coins = res.coins;
            SW.Sound.catchJingle();
            SW.UI.toast(SW.gearItem(kind, id).name + ' bought and equipped.');
          }
        } else {
          SW.equipGear(kind, id);
        }
        SW.UI.updateTopbar();
        SW.UI.showShop();
      });
    }
  },

  // The catch card: the fish drawn big, its numbers, and a best badge.
  showCatch: function showCatch(fish, isBest) {
    const html =
      '<div class="panel catch-panel">' +
      '<h2>' + (isBest ? 'New best!' : 'Caught!') + '</h2>' +
      '<canvas id="catchFish" width="360" height="140"></canvas>' +
      '<p class="catch-name">' + fish.species.name + '</p>' +
      '<p class="catch-stats">' + fish.len + ' cm · ' + fish.weight.toFixed(2) + ' kg · +' + fish.value + ' coins</p>' +
      '<button id="catchOk" class="big-btn">Keep fishing</button>' +
      '</div>';
    this.showModal(html);
    const c = this.el('catchFish');
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#12343f';
    ctx.fillRect(0, 0, 360, 140);
    SW.drawFishSprite(ctx, fish.species, 180, 72, Math.min(220, 90 + fish.len * 2.2), 1, 0.6);
    this.el('catchOk').addEventListener('click', function () {
      SW.UI.hideModal();
      SW.Game.afterCatch();
    });
  },

  // The end of the day: what the day was worth, and the next morning.
  showSummary: function showSummary(summary, onNextDay) {
    const best = summary.best
      ? '<p>Best catch: <b>' + summary.best.species + '</b> — ' + summary.best.len + ' cm, ' + summary.best.weight.toFixed(2) + ' kg, +' + summary.best.value + ' coins.</p>'
      : '<p>No fish today. The lake keeps its secrets.</p>';
    this.showModal(
      '<div class="panel summary-panel">' +
      '<h2>Day ' + summary.day + ' is done</h2>' +
      '<p class="summary-big">' + summary.count + ' fish · ' + summary.value + ' coins</p>' +
      best +
      '<p>Your purse holds <b>' + summary.coins + ' coins</b>. The shop keeps its hours.</p>' +
      '<button id="nextDayBtn" class="big-btn">Start Day ' + (summary.day + 1) + '</button>' +
      '</div>'
    );
    this.el('nextDayBtn').addEventListener('click', function () {
      SW.UI.hideModal();
      if (onNextDay) onNextDay();
    });
  },
};
