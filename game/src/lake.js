// Stillwater — the lake itself: sky, shore, water, and the angler.
// Everything on the canvas that is not a fish lives here. The sky follows
// the day clock, so dawn, noon and dusk each paint the water differently.
// Scenery layout uses its own fixed-seed generator so the picture is stable
// and never disturbs the gameplay random numbers.
SW.HORIZON = 330;

SW.SKY_STOPS = [
  { h: 6, top: '#8e7cc3', mid: '#e5989b', low: '#ffb703', sun: '#ffd166' },
  { h: 9, top: '#4a90d9', mid: '#87b5e0', low: '#cfe8ef', sun: '#fff3b0' },
  { h: 12, top: '#2f6db3', mid: '#6fa8dc', low: '#bcd8e8', sun: '#fffbe6' },
  { h: 15, top: '#3d7ab8', mid: '#7fb3d5', low: '#d6e9f0', sun: '#ffef9e' },
  { h: 18, top: '#5e548e', mid: '#e07a5f', low: '#f4a261', sun: '#ff9e00' },
];

SW.hexToRgb = function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
};

SW.lerpColor = function lerpColor(c1, c2, t) {
  const a = SW.hexToRgb(c1);
  const b = SW.hexToRgb(c2);
  const r = Math.round(SW.lerp(a[0], b[0], t));
  const g = Math.round(SW.lerp(a[1], b[1], t));
  const bl = Math.round(SW.lerp(a[2], b[2], t));
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
};

// Sky colours and sun position for an hour of the day (6..18).
SW.skyAt = function skyAt(hour) {
  const stops = SW.SKY_STOPS;
  let i = 0;
  while (i < stops.length - 2 && hour > stops[i + 1].h) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const t = SW.clamp((hour - a.h) / (b.h - a.h), 0, 1);
  const f = (hour - 6) / 12;
  const ang = Math.PI * (1 - f);
  return {
    top: SW.lerpColor(a.top, b.top, t),
    mid: SW.lerpColor(a.mid, b.mid, t),
    low: SW.lerpColor(a.low, b.low, t),
    sun: SW.lerpColor(a.sun, b.sun, t),
    sunX: 640 + 480 * Math.cos(ang),
    sunY: 300 - 215 * Math.sin(ang),
  };
};

// Fixed scenery layout: reeds, pads and clouds never move between runs.
SW._sceneryRng = SW.mulberry32(20261213);
SW._clouds = [];
for (let i = 0; i < 5; i++) {
  SW._clouds.push({
    x: SW._sceneryRng() * 1280,
    y: 40 + SW._sceneryRng() * 160,
    s: 0.7 + SW._sceneryRng() * 0.9,
    v: 4 + SW._sceneryRng() * 5,
  });
}
SW._pads = [];
for (let i = 0; i < 9; i++) {
  SW._pads.push({
    x: 350 + SW._sceneryRng() * 560,
    y: 430 + SW._sceneryRng() * 240,
    r: 16 + SW._sceneryRng() * 22,
    flower: SW._sceneryRng() < 0.3,
  });
}
SW._reeds = [];
for (let i = 0; i < 14; i++) {
  SW._reeds.push({
    x: 20 + SW._sceneryRng() * 90,
    h: 50 + SW._sceneryRng() * 60,
    lean: SW._sceneryRng() * 14 - 7,
  });
}
SW._shimmer = [];
for (let i = 0; i < 60; i++) {
  SW._shimmer.push({
    x: SW._sceneryRng() * 1280,
    y: 350 + SW._sceneryRng() * 430,
    len: 20 + SW._sceneryRng() * 70,
    ph: SW._sceneryRng() * SW.TAU,
    sp: 0.5 + SW._sceneryRng() * 1.5,
  });
}

SW.drawSky = function drawSky(ctx, hour, t) {
  const sky = SW.skyAt(hour);
  const g = ctx.createLinearGradient(0, 0, 0, SW.HORIZON);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, SW.HORIZON);
  // Sun with a soft halo.
  const halo = ctx.createRadialGradient(sky.sunX, sky.sunY, 4, sky.sunX, sky.sunY, 90);
  halo.addColorStop(0, sky.sun);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sky.sunX - 90, sky.sunY - 90, 180, 180);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sky.sunX, sky.sunY, 26, 0, SW.TAU);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const c of SW._clouds) {
    const cx = ((c.x + t * c.v) % 1400) - 60;
    const s = c.s;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 46 * s, 15 * s, 0, 0, SW.TAU);
    ctx.ellipse(cx - 30 * s, c.y + 6 * s, 30 * s, 11 * s, 0, 0, SW.TAU);
    ctx.ellipse(cx + 32 * s, c.y + 5 * s, 32 * s, 12 * s, 0, 0, SW.TAU);
    ctx.fill();
  }
  return sky;
};

// The far treeline and the grassy bank the angler stands on.
SW.drawShore = function drawShore(ctx, hour) {
  const sky = SW.skyAt(hour);
  ctx.fillStyle = '#2d4a32';
  ctx.beginPath();
  ctx.moveTo(0, SW.HORIZON);
  for (let x = 0; x <= 1280; x += 40) {
    const h = 18 + 14 * Math.sin(x * 0.021 + 1.7) + 8 * Math.sin(x * 0.053);
    ctx.lineTo(x, SW.HORIZON - h);
  }
  ctx.lineTo(1280, SW.HORIZON);
  ctx.closePath();
  ctx.fill();
  // A little cabin on the far shore, for scale.
  ctx.fillStyle = '#5b3a29';
  ctx.fillRect(1060, SW.HORIZON - 34, 46, 30);
  ctx.fillStyle = '#7f4f24';
  ctx.beginPath();
  ctx.moveTo(1054, SW.HORIZON - 34);
  ctx.lineTo(1083, SW.HORIZON - 52);
  ctx.lineTo(1112, SW.HORIZON - 34);
  ctx.closePath();
  ctx.fill();
  // The bank: a grassy strip along the near edge of the water.
  const g = ctx.createLinearGradient(0, SW.HORIZON - 6, 0, SW.HORIZON + 26);
  g.addColorStop(0, '#6a994e');
  g.addColorStop(1, '#386641');
  ctx.fillStyle = g;
  ctx.fillRect(0, SW.HORIZON - 6, 1280, 32);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, SW.HORIZON + 22, 1280, 4);
  return sky;
};

SW.drawWater = function drawWater(ctx, hour, t, tint) {
  const sky = SW.skyAt(hour);
  const g = ctx.createLinearGradient(0, SW.HORIZON, 0, 800);
  g.addColorStop(0, sky.low);
  g.addColorStop(0.25, tint || '#3a7ca5');
  g.addColorStop(1, '#12343f');
  ctx.fillStyle = g;
  ctx.fillRect(0, SW.HORIZON + 26, 1280, 800 - SW.HORIZON - 26);
  // Sun glint: a shimmering band under the sun.
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 26; i++) {
    const y = 360 + i * 17;
    const wob = Math.sin(t * 1.3 + i * 0.9) * 26;
    const w = 30 + i * 4;
    ctx.fillStyle = sky.sun;
    ctx.fillRect(sky.sunX - w / 2 + wob * 0.4, y, w, 3);
  }
  ctx.restore();
  // Moving shimmer strokes.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  for (const s of SW._shimmer) {
    const a = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
    ctx.globalAlpha = 0.05 + 0.12 * a;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.len, s.y);
    ctx.stroke();
  }
  ctx.restore();
};

// Reeds, lily pads, the dock, or the channel buoy, by spot.
SW.drawSpotScenery = function drawSpotScenery(ctx, spotId, t) {
  if (spotId === 'pads') {
    for (const p of SW._pads) {
      const bob = Math.sin(t * 0.8 + p.x * 0.05) * 2;
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, p.r, p.r * 0.55, 0, 0.3, SW.TAU - 0.3);
      ctx.fill();
      ctx.fillStyle = '#40916c';
      ctx.beginPath();
      ctx.ellipse(p.x - p.r * 0.2, p.y + bob - 2, p.r * 0.6, p.r * 0.32, 0, 0, SW.TAU);
      ctx.fill();
      if (p.flower) {
        ctx.fillStyle = '#ff8fab';
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * SW.TAU;
          ctx.beginPath();
          ctx.ellipse(p.x + Math.cos(a) * 6, p.y + bob - 4 + Math.sin(a) * 3, 4, 2.5, a, 0, SW.TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob - 4, 3, 0, SW.TAU);
        ctx.fill();
      }
    }
  }
  if (spotId === 'channel') {
    // A red-and-white buoy marking the drop-off, bobbing on the swell.
    const bx = 980;
    const by = 470 + Math.sin(t * 1.1) * 5;
    ctx.fillStyle = '#c1121f';
    ctx.beginPath();
    ctx.arc(bx, by, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(bx - 13, by - 2, 26, 8);
    ctx.fillStyle = '#c1121f';
    ctx.fillRect(bx - 2, by - 22, 4, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 12, 26, 5, 0, 0, SW.TAU);
    ctx.fill();
  }
  if (spotId === 'dock') {
    // The old dock reaches in from the right bank.
    ctx.fillStyle = '#6b4a2b';
    for (let i = 0; i < 6; i++) {
      const x = 1010 + i * 4;
      const y = 372 + i * 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.42);
      ctx.fillRect(-52, -7, 104, 14);
      ctx.restore();
    }
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(1006, 396, 10, 60);
    ctx.fillRect(1080, 430, 10, 60);
    // Rope hanging off the dock end.
    ctx.strokeStyle = '#d9c9a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1118, 452);
    ctx.quadraticCurveTo(1126, 490, 1114, 512);
    ctx.stroke();
  }
  // Reeds along the left edge, every spot.
  ctx.strokeStyle = '#386641';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const r of SW._reeds) {
    const sway = Math.sin(t * 0.9 + r.x) * 4;
    ctx.beginPath();
    ctx.moveTo(r.x, 800);
    ctx.quadraticCurveTo(r.x + r.lean + sway, 800 - r.h * 0.6, r.x + r.lean * 2 + sway, 800 - r.h);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
};

// The angler on the bank, rod in hand. rodAngle in radians from the
// horizontal; bend 0..1 bends the tip toward the water when a fish pulls.
SW.drawAngler = function drawAngler(ctx, rodAngle, bend, t) {
  const x = 150;
  const y = SW.HORIZON + 24;
  // Legs.
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 52);
  ctx.lineTo(x - 12, y);
  ctx.moveTo(x + 4, y - 52);
  ctx.lineTo(x + 12, y);
  ctx.stroke();
  // Torso: a red flannel shirt.
  ctx.fillStyle = '#a4133c';
  ctx.beginPath();
  ctx.roundRect(x - 17, y - 104, 34, 56, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 17, y - 86);
  ctx.lineTo(x + 17, y - 86);
  ctx.moveTo(x - 17, y - 70);
  ctx.lineTo(x + 17, y - 70);
  ctx.stroke();
  // Head and a wide-brim hat.
  ctx.fillStyle = '#e0ac69';
  ctx.beginPath();
  ctx.arc(x + 2, y - 118, 13, 0, SW.TAU);
  ctx.fill();
  ctx.fillStyle = '#7f4f24';
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 126, 22, 6, 0, 0, SW.TAU);
  ctx.fill();
  ctx.fillRect(x - 9, y - 140, 22, 12);
  // Arms reaching to the rod.
  const hx = x + 26;
  const hy = y - 92;
  ctx.strokeStyle = '#a4133c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 96);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // The rod: butt at the hands, tip out over the water, bending with bend.
  const rodLen = 150;
  const tipX = hx + Math.cos(rodAngle) * rodLen;
  const tipY = hy + Math.sin(rodAngle) * rodLen - bend * 34;
  const midX = (hx + tipX) / 2;
  const midY = (hy + tipY) / 2 - bend * 14 + Math.sin(t * 1.4) * 1.5;
  ctx.strokeStyle = '#5b3a29';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.lineCap = 'butt';
  return { tipX, tipY };
};

// The bobber: red cap, white belly, riding the swell. dip 0..1 sinks it.
SW.drawBobber = function drawBobber(ctx, x, y, dip, t) {
  const bobY = y + Math.sin(t * 1.6 + x * 0.05) * 2.5 + dip * 14;
  // Ring on the water around it.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 16 + dip * 6, 5 + dip * 2, 0, 0, SW.TAU);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(dip * 0.5);
  ctx.fillStyle = '#e5383b';
  ctx.beginPath();
  ctx.arc(0, -2, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(0, 2, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e5383b';
  ctx.fillRect(-1.5, -16, 3, 8);
  ctx.restore();
};

// The line from the rod tip to the bobber (or the fish). sag droops when
// slack; tension near 1 pulls it straight and turns it red.
SW.drawLine = function drawLine(ctx, x1, y1, x2, y2, sag, tension) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + sag * (1 - tension);
  ctx.strokeStyle = tension > 0.7 ? '#ff5964' : tension > 0.4 ? '#ffd166' : 'rgba(248,249,250,0.9)';
  ctx.lineWidth = tension > 0.7 ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
};

// Ripples and splash droplets. Pure decoration, driven by the game.
SW.Particles = {
  ripples: [],
  drops: [],

  spawnRipple: function spawnRipple(x, y, maxR) {
    this.ripples.push({ x, y, r: 4, maxR: maxR || 46, a: 0.6 });
  },

  spawnSplash: function spawnSplash(x, y, n) {
    this.spawnRipple(x, y, 60);
    for (let i = 0; i < (n || 10); i++) {
      this.drops.push({
        x, y,
        vx: SW.rand(-90, 90),
        vy: SW.rand(-260, -60),
        life: SW.rand(0.3, 0.6),
        t: 0,
      });
    }
  },

  update: function update(dt) {
    for (const r of this.ripples) {
      r.r += dt * 70;
      r.a -= dt * 0.9;
    }
    this.ripples = this.ripples.filter((r) => r.a > 0 && r.r < r.maxR);
    for (const d of this.drops) {
      d.t += dt;
      d.vy += 700 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    this.drops = this.drops.filter((d) => d.t < d.life && d.y < 800);
  },

  draw: function draw(ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    for (const r of this.ripples) {
      ctx.globalAlpha = Math.max(0, r.a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, SW.TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const d of this.drops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.2, 0, SW.TAU);
      ctx.fill();
    }
  },
};
