// Stillwater — the game itself: the state machine, the input, and the loop.
// States: title, then fishing with sub-states idle, casting, flying,
// waiting, bite, fight and caught. The bite is a reading test, not a reflex
// test: nibbles dip the bobber a little, a real bite drags it under, and
// striking on a nibble scares the fish away.
SW.Game = {
  canvas: null,
  ctx: null,
  state: 'title',
  sub: 'idle',
  paused: false,
  shopOpen: false,
  spot: SW.SPOTS.pads,
  bobber: { x: 0, y: 0, visible: false, dip: 0, fromX: 0, fromY: 0, animT: 0 },
  cast: { power: 0, dir: 1 },
  bitePlan: null,
  hooked: null,
  reeling: false,
  rodAngle: -0.5,
  rodBend: 0,
  t: 0,
  birdTimer: 18,
  lastTs: 0,
  lastClockText: null,

  init: function init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    SW.UI.build();
    SW.AmbientFish.reset(this.spot);
    SW.UI.markSpot(this.spot.id);
    this.wireInput();
    this.showTitle(false);
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
      this.lastTs = ts;
      if (!this.paused) this.update(dt);
      // The clock in the top bar ticks live; the other top-bar fields
      // only change on events, but refreshing them here is harmless.
      const ct = SW.Day.clockText();
      if (ct !== this.lastClockText) {
        this.lastClockText = ct;
        SW.UI.updateTopbar();
      }
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },

  // ---- screens ----------------------------------------------------------

  showTitle: function showTitle(isHelp) {
    this.paused = true;
    const self = this;
    SW.UI.showTitle(function () {
      self.paused = false;
      if (self.state === 'title') self.startGame();
    });
  },

  startGame: function startGame() {
    this.state = 'fishing';
    this.sub = 'idle';
    SW.AmbientFish.reset(this.spot);
    SW.UI.markSpot(this.spot.id);
    SW.UI.updateTopbar();
    SW.UI.updateLog();
  },

  // ---- spots and bait ----------------------------------------------------

  chooseSpot: function chooseSpot(id) {
    if (this.state !== 'fishing') return;
    if (this.sub === 'fight' || this.sub === 'casting' || this.sub === 'flying') {
      SW.UI.toast('Not while the line is out.');
      return;
    }
    const spot = SW.SPOTS[id];
    if (!spot || spot.id === this.spot.id) return;
    this.spot = spot;
    this.bobber.visible = false;
    this.bitePlan = null;
    this.sub = 'idle';
    SW.AmbientFish.reset(spot);
    SW.UI.markSpot(spot.id);
    SW.UI.toast(spot.name + ' — ' + spot.flavor);
    SW.Sound.click();
  },

  cycleBait: function cycleBait() {
    const owned = SW.BAITS.filter((b) => SW.owned('bait', b.id));
    if (owned.length < 2) {
      SW.UI.toast('Only Worm in the box — the shop sells more baits.');
      return;
    }
    const i = owned.findIndex((b) => b.id === SW.gear.bait);
    const next = owned[(i + 1) % owned.length];
    SW.gear.bait = next.id;
    SW.UI.updateTopbar();
    SW.UI.toast('Bait: ' + next.name + ' — ' + next.desc);
    SW.Sound.click();
  },

  // ---- casting -----------------------------------------------------------

  castStart: function castStart() {
    if (this.sub !== 'idle') return;
    this.sub = 'casting';
    this.cast.power = 0;
    this.cast.dir = 1;
    SW.Sound.click();
  },

  castLock: function castLock() {
    if (this.sub !== 'casting') return;
    const rod = SW.currentRod();
    const power = this.cast.power * rod.cast;
    const tx = SW.rand(this.spot.bobberX[0], this.spot.bobberX[1]);
    const ty = SW.lerp(650, 450, power);
    const tip = this.rodTip();
    this.bobber.fromX = tip.x;
    this.bobber.fromY = tip.y;
    this.bobber.x = tx;
    this.bobber.y = ty;
    this.bobber.animT = 0;
    this.bobber.visible = true;
    this.sub = 'flying';
    SW.Sound.noise(0.25, 0.12, 2000, 'bandpass');
  },

  rodTip: function rodTip() {
    const hx = 150 + 26;
    const hy = SW.HORIZON + 24 - 92;
    const rodLen = 150;
    const ang = this.rodAngle;
    return {
      x: hx + Math.cos(ang) * rodLen,
      y: hy + Math.sin(ang) * rodLen - this.rodBend * 34,
    };
  },

  // ---- the bite ----------------------------------------------------------

  scheduleBite: function scheduleBite() {
    const hour = SW.Day.hour();
    const fish = SW.rollFish(SW.speciesAt(this.spot, SW.gear.bait, hour));
    const prime = SW.isSpotPrime(this.spot, hour) ? 0.6 : 1;
    const events = [];
    let at = this.t + SW.rand(2.5, 6) * prime;
    const nibbles = SW.randInt(fish.species.nibbles[0], fish.species.nibbles[1]);
    for (let i = 0; i < nibbles; i++) {
      events.push({ at, kind: 'nibble' });
      at += SW.rand(0.7, 1.4);
    }
    const biteAt = at + SW.rand(0.9, 1.8);
    this.bitePlan = { fish, events, biteAt, biteDeadline: biteAt + 1.25, next: 0 };
  },

  // The player struck. What happens depends on the moment.
  setHook: function setHook() {
    if (this.sub === 'idle') {
      this.castStart();
      return;
    }
    if (this.sub === 'casting') {
      this.castLock();
      return;
    }
    if (this.sub === 'waiting') {
      // Struck on a nibble, or on nothing at all: the fish is gone.
      SW.Particles.spawnSplash(this.bobber.x, this.bobber.y, 8);
      SW.Sound.splash(false);
      SW.UI.toast('Too soon — you scared it off.');
      this.bobber.visible = false;
      this.bitePlan = null;
      this.sub = 'idle';
      SW.Day.advance(3);
      return;
    }
    if (this.sub === 'bite') {
      const fish = this.bitePlan.fish;
      const power = this.cast.power;
      this.hooked = SW.createHookedFish(fish, 0.5 + 0.35 * (1 - power));
      this.bitePlan = null;
      this.sub = 'fight';
      SW.Particles.spawnSplash(this.bobber.x, this.bobber.y, 14);
      SW.Sound.splash(true);
      SW.UI.toast('Fish on! Hold to reel — watch the line.');
    }
  },

  landCatch: function landCatch() {
    const fish = this.hooked.fish;
    const prevBest = SW.Log.best();
    const isBest = !prevBest || fish.value > prevBest.value;
    SW.player.coins += fish.value;
    SW.Log.add(fish);
    SW.Day.advance(25);
    this.hooked = null;
    this.bobber.visible = false;
    this.sub = 'caught';
    SW.Particles.spawnSplash(this.bobber.x, this.bobber.y, 18);
    SW.Sound.catchJingle();
    SW.UI.updateTopbar();
    SW.UI.updateLog();
    SW.UI.showCatch(fish, isBest);
  },

  afterCatch: function afterCatch() {
    this.sub = 'idle';
    this.maybeEndDay();
  },

  loseCatch: function loseCatch(reason) {
    this.hooked = null;
    this.bobber.visible = false;
    this.sub = 'idle';
    SW.Day.advance(10);
    SW.Sound.loseSigh();
    SW.UI.toast(reason);
    this.maybeEndDay();
  },

  maybeEndDay: function maybeEndDay() {
    if (SW.Day.isOver() && !SW.UI.modalOpen()) {
      const self = this;
      SW.UI.showSummary(SW.daySummary(), function () {
        SW.Log.clear();
        SW.Day.nextDay();
        SW.UI.updateTopbar();
        SW.UI.updateLog();
        self.sub = 'idle';
      });
    }
  },

  // ---- shop --------------------------------------------------------------

  openShop: function openShop() {
    if (this.state !== 'fishing') return;
    if (this.sub === 'fight' || this.sub === 'casting' || this.sub === 'flying') {
      SW.UI.toast('Not while you are fighting a fish.');
      return;
    }
    this.shopOpen = true;
    SW.UI.showShop();
  },

  closeShop: function closeShop() {
    this.shopOpen = false;
  },

  // ---- update ------------------------------------------------------------

  update: function update(dt) {
    this.t += dt;
    SW.AmbientFish.update(dt);
    SW.Particles.update(dt);
    // The clock runs with the fishing: waiting is slow time, a fight is
    // nearly real time, and the shop and the modals stop it.
    if (this.state === 'fishing' && !this.shopOpen && !SW.UI.modalOpen()) {
      if (this.sub === 'waiting' || this.sub === 'bite') SW.Day.advance(dt * 3);
      else if (this.sub === 'fight') SW.Day.advance(dt * 0.5);
      else if (this.sub === 'idle') SW.Day.advance(dt * 1);
      if (SW.Day.isOver() && this.sub === 'idle') this.maybeEndDay();
    }
    // Birds, now and then.
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = SW.rand(15, 40);
      SW.Sound.chirp();
    }
    // The cast meter sweeps while the player aims.
    if (this.sub === 'casting') {
      this.cast.power += this.cast.dir * dt * 1.4;
      if (this.cast.power >= 1) { this.cast.power = 1; this.cast.dir = -1; }
      if (this.cast.power <= 0) { this.cast.power = 0; this.cast.dir = 1; }
      this.rodAngle = -0.5 - this.cast.power * 0.25;
      return;
    }
    // The bobber flies out on an arc.
    if (this.sub === 'flying') {
      this.bobber.animT += dt / 0.45;
      const k = SW.smooth(this.bobber.animT);
      const x = SW.lerp(this.bobber.fromX, this.bobber.x, k);
      const y = SW.lerp(this.bobber.fromY, this.bobber.y, k) - Math.sin(k * Math.PI) * 120;
      this._flyX = x;
      this._flyY = y;
      if (this.bobber.animT >= 1) {
        SW.Particles.spawnRipple(this.bobber.x, this.bobber.y, 40);
        SW.Sound.splash(false);
        this.sub = 'waiting';
        this.scheduleBite();
      }
      return;
    }
    // Waiting: nibbles, then the bite, then the fish leaves.
    if ((this.sub === 'waiting' || this.sub === 'bite') && this.bitePlan && !this.shopOpen) {
      const plan = this.bitePlan;
      while (plan.next < plan.events.length && this.t >= plan.events[plan.next].at) {
        plan.next++;
        this.bobber.dip = 0.6;
        SW.Particles.spawnRipple(this.bobber.x, this.bobber.y, 26);
        SW.Sound.tick();
      }
      if (this.sub === 'waiting' && this.t >= plan.biteAt) {
        this.sub = 'bite';
        this.bobber.dip = 1;
        SW.Particles.spawnSplash(this.bobber.x, this.bobber.y, 12);
        SW.Sound.bitePlip();
      }
      if (this.sub === 'bite' && this.t > plan.biteDeadline) {
        SW.UI.toast('It stole the bait.');
        this.bobber.visible = false;
        this.bitePlan = null;
        this.sub = 'idle';
        SW.Day.advance(5);
      }
    }
    this.bobber.dip = Math.max(0, this.bobber.dip - dt * 1.4);
    // The fight.
    if (this.sub === 'fight' && this.hooked) {
      const rod = SW.currentRod();
      const line = SW.currentLine();
      const result = this.hooked.update(dt, this.reeling, rod, line, this.bobber);
      this.rodBend = this.hooked.tension;
      this.rodAngle = -0.5 + this.hooked.tension * 0.35;
      if (this.reeling && Math.random() < dt * 8) SW.Sound.reelClick();
      if (this.hooked.tension > line.snap - 0.12 && Math.random() < dt * 6) SW.Sound.strain();
      if (result === 'jump') {
        SW.Particles.spawnSplash(this.hooked.x, this.hooked.y - 10, 16);
        SW.Sound.splash(true);
        SW.UI.toast(this.hooked.fish.species.name + ' jumps!');
      } else if (result === 'snapped') {
        this.loseCatch('The line snapped!');
      } else if (result === 'escaped') {
        this.loseCatch('Slack line — it shook the hook free.');
      } else if (result === 'caught') {
        this.landCatch();
      }
    } else {
      this.rodBend = 0;
      this.rodAngle = -0.5;
    }
  },

  // ---- render ------------------------------------------------------------

  render: function render() {
    const ctx = this.ctx;
    const hour = SW.Day.hour();
    SW.drawSky(ctx, hour, this.t);
    SW.drawShore(ctx, hour);
    SW.drawWater(ctx, hour, this.t, this.spot.water);
    SW.drawSpotScenery(ctx, this.spot.scenery, this.t);
    SW.AmbientFish.draw(ctx);
    // The hooked fish, under the water near the bobber.
    if (this.sub === 'fight' && this.hooked) {
      const f = this.hooked.fish;
      SW.drawFishSprite(ctx, f.species, this.hooked.x, this.hooked.y, 50 + f.len * 1.4, this.hooked.dir, this.hooked.wiggle);
    }
    // The bobber, riding the water (or flying through the air).
    if (this.bobber.visible) {
      if (this.sub === 'flying') {
        SW.drawBobber(ctx, this._flyX, this._flyY, 0, this.t);
      } else if (this.sub !== 'fight') {
        SW.drawBobber(ctx, this.bobber.x, this.bobber.y, this.bobber.dip, this.t);
      }
    }
    // The angler, then the line from the rod tip.
    const tip = SW.drawAngler(ctx, this.rodAngle, this.rodBend, this.t);
    if (this.bobber.visible && this.sub !== 'fight') {
      const bx = this.sub === 'flying' ? this._flyX : this.bobber.x;
      const by = this.sub === 'flying' ? this._flyY : this.bobber.y;
      SW.drawLine(ctx, tip.tipX, tip.tipY, bx, by, 26, this.sub === 'bite' ? 0.55 : 0.12);
    }
    if (this.sub === 'fight' && this.hooked) {
      SW.drawLine(ctx, tip.tipX, tip.tipY, this.hooked.x, this.hooked.y, 4, this.hooked.tension);
    }
    SW.Particles.draw(ctx);
    this.renderMeters(ctx);
  },

  renderMeters: function renderMeters(ctx) {
    // The cast meter, while aiming.
    if (this.sub === 'casting') {
      const x = 300;
      const y0 = 420;
      const h = 200;
      ctx.fillStyle = 'rgba(10,20,30,0.65)';
      ctx.fillRect(x - 16, y0 - 24, 32, h + 48);
      ctx.fillStyle = '#2d6a4f';
      ctx.fillRect(x - 10, y0 + h * 0.5, 20, h * 0.5);
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(x - 10, y0 + h * 0.2, 20, h * 0.3);
      ctx.fillStyle = '#e5383b';
      ctx.fillRect(x - 10, y0, 20, h * 0.2);
      const my = y0 + h - this.cast.power * h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 16, my - 3, 32, 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAST', x, y0 - 32);
      ctx.fillText('click to lock', x, y0 + h + 22);
      return;
    }
    // The bite flag: a big "!" over a plunging bobber.
    if (this.sub === 'bite') {
      const pulse = 1 + Math.sin(this.t * 10) * 0.12;
      ctx.save();
      ctx.translate(this.bobber.x, this.bobber.y - 56);
      ctx.scale(pulse, pulse);
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#111111';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#ffd166';
      ctx.fillText('!', 0, 0);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SET THE HOOK!  (click / Space)', this.bobber.x, this.bobber.y - 84);
      return;
    }
    // The fight: tension and stamina, with the line's snap point marked.
    if (this.sub === 'fight' && this.hooked) {
      const line = SW.currentLine();
      const x = 920; // clear of the log sidebar on the right
      const y0 = 420;
      const h = 200;
      const tension = this.hooked.tension;
      ctx.fillStyle = 'rgba(10,20,30,0.65)';
      ctx.fillRect(x - 52, y0 - 30, 104, h + 84);
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(x - 10, y0, 20, h);
      const th = tension * h;
      ctx.fillStyle = tension > 0.7 ? '#e5383b' : tension > 0.4 ? '#e9c46a' : '#52b788';
      ctx.fillRect(x - 10, y0 + h - th, 20, th);
      const snapY = y0 + h - line.snap * h;
      ctx.strokeStyle = '#ff5964';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 18, snapY);
      ctx.lineTo(x + 18, snapY);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LINE', x, y0 - 36);
      ctx.font = '13px sans-serif';
      ctx.fillText('snap', x + 34, snapY + 4);
      // Stamina, under the tension bar.
      const sw = 76;
      const sy = y0 + h + 22;
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(x - sw / 2, sy, sw, 12);
      ctx.fillStyle = '#48cae4';
      ctx.fillRect(x - sw / 2, sy, sw * (this.hooked.stamina / this.hooked.staminaMax), 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('FISH', x, sy + 28);
      // Who is on the line.
      const f = this.hooked.fish;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(f.species.name + ' · ' + f.weight.toFixed(2) + ' kg', x, y0 - 52);
    }
  },

  // ---- input ---------------------------------------------------------------

  wireInput: function wireInput() {
    const self = this;
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', function (ev) {
      SW.Sound.ensure();
      if (SW.UI.modalOpen()) return;
      if (self.state !== 'fishing' || self.paused) return;
      const rect = canvas.getBoundingClientRect();
      const x = (ev.clientX - rect.left) * (1280 / rect.width);
      const y = (ev.clientY - rect.top) * (800 / rect.height);
      if (self.sub === 'fight') {
        self.reeling = true;
        return;
      }
      if (self.sub === 'idle' && y < SW.HORIZON + 40) return; // cast from the water
      self.setHook();
    });
    window.addEventListener('pointerup', function () {
      self.reeling = false;
    });
    window.addEventListener('keydown', function (ev) {
      if (ev.key === ' ' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown') ev.preventDefault();
      SW.Sound.ensure();
      if (SW.UI.modalOpen()) {
        if (ev.key === 'Escape' && self.shopOpen) {
          SW.UI.hideModal();
          self.closeShop();
        }
        if (ev.key === 'Enter') {
          const btn = document.querySelector('#modal .big-btn');
          if (btn) btn.click();
        }
        return;
      }
      if (ev.key === 'Escape') {
        self.paused = !self.paused;
        SW.UI.toast(self.paused ? 'Paused — Esc to resume.' : 'Back to the water.');
        return;
      }
      if (self.state === 'title') {
        if (ev.key === 'Enter' || ev.key === ' ') {
          const btn = document.getElementById('startBtn');
          if (btn) btn.click();
        }
        return;
      }
      if (self.paused) return;
      if (ev.key === ' ') {
        if (self.sub === 'fight') self.reeling = true;
        else if (!ev.repeat) self.setHook();
      } else if (ev.key === '1' || ev.key === '2' || ev.key === '3') {
        self.chooseSpot(SW.SPOT_LIST[Number(ev.key) - 1].id);
      } else if (ev.key === 'b' || ev.key === 'B') {
        self.cycleBait();
      } else if (ev.key === 's' || ev.key === 'S') {
        if (self.shopOpen) {
          SW.UI.hideModal();
          self.closeShop();
        } else self.openShop();
      } else if (ev.key === 'm' || ev.key === 'M') {
        const muted = SW.Sound.toggleMute();
        SW.UI.el('soundBtn').textContent = muted ? 'Sound: Off (M)' : 'Sound: On (M)';
      }
    });
    window.addEventListener('keyup', function (ev) {
      if (ev.key === ' ') self.reeling = false;
    });
  },

  // ---- screenshot setups ---------------------------------------------------
  // Deterministic scenes for the entry's screenshots. Each one runs the
  // game's own functions, so every pixel is a real render of a real state.

  demoCatch: function demoCatch(speciesId, sizeFrac) {
    const sp = SW.SPECIES[speciesId];
    const f = sizeFrac === undefined ? SW.rand(0.4, 0.9) : sizeFrac;
    const len = Math.round(SW.lerp(sp.minLen, sp.maxLen, f));
    const weight = SW.lerp(sp.minW, sp.maxW, f * f);
    const value = Math.max(1, Math.round(SW.lerp(sp.minVal, sp.maxVal, f)));
    const fish = { species: sp, sizeFrac: f, len, weight: Math.round(weight * 100) / 100, value };
    SW.player.coins += value;
    SW.Log.add(fish);
    return fish;
  },

  setupShot: function setupShot(name) {
    if (name === 'start') {
      this.state = 'title';
      this.sub = 'idle';
      this.showTitle(false);
      return;
    }
    this.state = 'fishing';
    this.sub = 'idle';
    this.paused = false;
    SW.UI.hideModal();
    SW.AmbientFish.reset(this.spot);
    SW.UI.markSpot(this.spot.id);
    if (name === 'play') {
      SW.Day.minutes = 7 * 60 + 20;
      this.demoCatch('bluegill', 0.6);
      this.demoCatch('perch', 0.75);
      this.bobber.x = 620;
      this.bobber.y = 520;
      this.bobber.visible = true;
      this.sub = 'waiting';
      this.scheduleBite();
      this.bitePlan.biteAt = this.t + 30; // no bite during the shot
      for (const e of this.bitePlan.events) e.at = this.t + 30;
    } else if (name === 'fight') {
      SW.Day.minutes = 8 * 60 + 10;
      this.demoCatch('bluegill', 0.5);
      this.bobber.x = 620;
      this.bobber.y = 520;
      this.bobber.visible = true;
      const fish = this.demoCatch('bass', 0.8);
      SW.Log.entries.pop(); // the bass is still on the line, not in the creel
      SW.player.coins -= fish.value;
      this.hooked = SW.createHookedFish(fish, 0.5);
      this.hooked.stamina = this.hooked.staminaMax * 0.6;
      this.hooked.tension = 0.55;
      this.hooked.x = 640;
      this.hooked.y = 570;
      this.sub = 'fight';
    } else if (name === 'shop') {
      SW.Day.minutes = 10 * 60 + 30;
      this.demoCatch('perch', 0.7);
      this.demoCatch('bass', 0.65);
      this.demoCatch('bluegill', 0.8);
      this.shopOpen = true;
      SW.UI.showShop();
    } else if (name === 'catch') {
      SW.Day.minutes = 9 * 60 + 5;
      this.demoCatch('bluegill', 0.5);
      const fish = this.demoCatch('trout', 0.85);
      this.sub = 'caught';
      SW.UI.showCatch(fish, true);
    } else if (name === 'summary') {
      SW.Day.minutes = 1080;
      this.demoCatch('bluegill', 0.6);
      this.demoCatch('perch', 0.7);
      this.demoCatch('bass', 0.75);
      this.demoCatch('trout', 0.8);
      this.demoCatch('catfish', 0.65);
      SW.UI.showSummary(SW.daySummary(), function () {
        SW.Log.clear();
        SW.Day.nextDay();
        SW.UI.updateTopbar();
        SW.UI.updateLog();
      });
    }
    SW.UI.updateTopbar();
    SW.UI.updateLog();
  },
};
