// Stillwater — fish behaviour and fish drawing.
// Ambient fish drift under the water so the lake feels alive. A hooked fish
// is a small fight simulation: it runs, rests and sometimes jumps, and the
// angler's reeling drains its stamina while the line tension decides
// whether it snaps or shakes free.

// Draw one fish, side view, at (x, y), lenPx long, facing dir (1 right,
// -1 left). wiggle bends the tail. Each species is drawn like itself:
// sunfish round with a blue gill spot, perch barred, bass long-jawed, trout
// pink-striped and spotted, catfish whiskered and dark.
SW.drawFishSprite = function drawFishSprite(ctx, species, x, y, lenPx, dir, wiggle) {
  const s = lenPx / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  const body = species.body;
  const belly = species.belly;
  // Tail, wagging with the swim.
  const wag = Math.sin(wiggle) * 8;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-58, -16 + wag);
  ctx.lineTo(-58, 16 + wag);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, species.pattern === 'sunfish' ? 30 : 20, 0, 0, SW.TAU);
  ctx.fill();
  // Belly.
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(4, 9, 30, 10, 0, 0, Math.PI);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.lineTo(6, -30);
  ctx.lineTo(20, -14);
  ctx.closePath();
  ctx.fill();
  if (species.pattern === 'sunfish') {
    ctx.fillStyle = species.accent;
    ctx.beginPath();
    ctx.arc(-6, -8, 6, 0, SW.TAU);
    ctx.fill();
  }
  if (species.pattern === 'perch') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const bx = -26 + i * 13;
      ctx.beginPath();
      ctx.moveTo(bx, -16);
      ctx.lineTo(bx + 4, 16);
      ctx.stroke();
    }
  }
  if (species.pattern === 'bass') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.lineTo(28, 2);
    ctx.stroke();
    // The big jaw.
    ctx.beginPath();
    ctx.moveTo(30, 4);
    ctx.lineTo(14, 12);
    ctx.stroke();
  }
  if (species.pattern === 'trout') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, -2);
    ctx.lineTo(34, -2);
    ctx.stroke();
    ctx.fillStyle = '#212529';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(-30 + i * 7 + ((i * 37) % 5), -12 + ((i * 13) % 18), 1.8, 0, SW.TAU);
      ctx.fill();
    }
  }
  if (species.pattern === 'catfish') {
    // Whiskers.
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(38, 2);
    ctx.quadraticCurveTo(56, 8, 62, 20);
    ctx.moveTo(38, -2);
    ctx.quadraticCurveTo(56, -8, 62, -18);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(26, -6, 4.5, 0, SW.TAU);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(27, -6, 2.2, 0, SW.TAU);
  ctx.fill();
  ctx.restore();
};

// Fish that just swim around, minding their own business.
SW.AmbientFish = {
  list: [],

  reset: function reset(spot) {
    this.list = [];
    const ids = Object.keys(spot.fish);
    for (let i = 0; i < 5; i++) {
      const sp = SW.SPECIES[SW.pick(ids)];
      this.list.push({
        species: sp,
        x: SW.rand(380, 900),
        y: SW.rand(420, 720),
        depth: SW.rand(0.4, 1),
        dir: SW.chance(0.5) ? 1 : -1,
        speed: SW.rand(8, 22),
        phase: SW.rand(0, SW.TAU),
      });
    }
  },

  update: function update(dt) {
    for (const f of this.list) {
      f.phase += dt * 3;
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(f.phase * 0.5) * 6 * dt;
      if (f.x < 340) f.dir = 1;
      if (f.x > 980) f.dir = -1;
    }
  },

  draw: function draw(ctx) {
    for (const f of this.list) {
      ctx.save();
      ctx.globalAlpha = 0.35 + f.depth * 0.25;
      SW.drawFishSprite(ctx, f.species, f.x, f.y, 46 + f.depth * 30, f.dir, f.phase);
      ctx.restore();
    }
  },
};

// The fight: a hooked fish with stamina, distance and moods. update() is
// called every frame while reeling is true/false; it returns 'caught',
// 'snapped', 'escaped', 'jump' or null. Distance 1 is far out, 0 is in
// the net. Tension 0..1; the line parts at the line's snap value.
SW.createHookedFish = function createHookedFish(fish, startDistance) {
  const sp = fish.species;
  return {
    fish,
    staminaMax: 0.5 + sp.fight * 0.8,
    stamina: 0.5 + sp.fight * 0.8,
    distance: startDistance,
    tension: 0.25,
    slackTime: 0,
    mode: 'rest',
    modeT: SW.rand(1.2, 2.4),
    jumpAt: sp.jumpy ? SW.rand(4, 9) : Infinity,
    fightT: 0,
    x: 0,
    y: 0,
    dir: 1,
    wiggle: 0,

    update: function update(dt, reeling, rod, line, bobber) {
      this.fightT += dt;
      this.modeT -= dt;
      this.wiggle += dt * (this.mode === 'run' ? 14 : 7);
      const fight = this.fish.species.fight;
      // The fish changes its mind on a schedule.
      if (this.modeT <= 0) {
        if (this.mode === 'run') {
          this.mode = 'rest';
          this.modeT = SW.rand(1.5, 3.0);
        } else {
          this.mode = 'run';
          this.modeT = SW.rand(1.0, 2.2) * (0.7 + fight * 0.6);
        }
      }
      // A jump, if this species jumps and the moment is right.
      if (this.fightT > this.jumpAt && this.stamina > 0.35) {
        this.jumpAt = Infinity;
        this.tension = Math.min(1, this.tension + 0.15);
        return 'jump';
      }
      // Tension: reeling pulls it up, a run pulls it up, and a loose drag
      // pays line out. Doing the right thing — easing off when the fish
      // runs — always sheds tension; only reeling into a run is dangerous.
      if (reeling) this.tension += dt * 0.30 * (0.5 + fight);
      if (this.mode === 'run') this.tension += dt * 0.18 * (0.5 + fight);
      if (!reeling) this.tension -= dt * 0.55;
      this.tension = SW.clamp(this.tension, 0, 1);
      if (this.tension >= line.snap) return 'snapped';
      // Slack: leave the line loose too long and the hook shakes free.
      if (!reeling && this.mode === 'rest') this.slackTime += dt;
      else this.slackTime = 0;
      if (this.slackTime > 6) return 'escaped';
      // Distance: a run pulls the fish out, reeling during a rest brings it in.
      if (this.mode === 'run') {
        this.distance += (this.fish.species.runSpeed / 900) * dt;
      } else if (reeling) {
        const tired = 1.3 - (this.stamina / this.staminaMax);
        this.distance -= 0.16 * rod.reel * tired * dt;
        this.stamina -= 0.13 * rod.reel * dt;
      }
      // A run against the drag tires the fish a little too.
      if (this.mode === 'run') this.stamina -= 0.03 * dt;
      this.stamina = Math.max(0, this.stamina);
      this.distance = SW.clamp(this.distance, 0, 1);
      // Screen position: near the bobber, darting with the fight.
      const dart = this.mode === 'run' ? Math.sin(this.fightT * 6) * 26 : Math.sin(this.fightT * 2) * 8;
      this.x = bobber.x + dart + this.distance * 60;
      this.y = bobber.y + 42 + Math.sin(this.fightT * 3) * 10;
      this.dir = this.mode === 'run' ? 1 : (dart >= 0 ? 1 : -1);
      if (this.distance <= 0.02 && this.stamina <= this.staminaMax * 0.6) return 'caught';
      if (this.distance <= 0.005) return 'caught';
      return null;
    },
  };
};
