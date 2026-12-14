# Stillwater — a day on the lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/MrWednes/best-fishing-game-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/MrWednes/best-fishing-game-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, original fishing game for the make.fun "Make the best fishing
game" bounty. Vanilla JavaScript + Canvas, no libraries, no network: open
`game/index.html` from any static server (or just double-click it) and play.

You have one day on the lake, from 06:00 to 18:00. Pick a spot, pick a bait,
read the bobber, and bring the fish in without snapping the line. The fish
you land are sold at the lakeside stand; spend the coins on better rods,
stronger line, and new baits.

## How to play

- **Pick a spot** — click a spot tab or press `1` / `2` / `3`. Lily Pads are
  shallow and weedy, the Deep Channel holds the big trout and catfish, the
  Old Dock fishes best at dusk. Different fish live in each spot.
- **Pick a bait** — press `B` or use the Shop. Worms tempt bluegill, perch
  and catfish; minnows tempt bass, perch and trout; flies tempt trout and
  bass.
- **Cast** — click the water (or press `Space`). A power meter sweeps; click
  again to lock the cast. A longer rod casts further.
- **Read the bobber** — nibbles are small dips; a real bite drags the bobber
  under with a splash and a `!`. Set the hook (click or `Space`) only on the
  bite: striking on a nibble scares the fish off.
- **Fight** — hold mouse or `Space` to reel. Watch the tension meter: reel
  too hard while the fish runs and the line snaps; leave it slack and the
  fish shakes free. Reel when the fish rests, ease off when it runs. When
  its stamina is gone, it is yours.
- **Shop** — press `S` or click Shop between casts. Better rods cast further
  and reel harder; stronger line forgives more tension; new baits open new
  species.

## The lake

Five species, each with its own look, hours, and temper: Bluegill, Yellow
Perch, Largemouth Bass, Rainbow Trout, and Channel Catfish. Dawn and dusk
bite best; midday is slow. The sky, the light on the water, and the fish
follow the clock.

Keys: `Space` cast / set hook / reel (hold), `1`–`3` spots, `B` bait,
`S` shop, `M` sound, `Esc` pause, `Enter` start.

## Run it

```sh
# serve game/ however you like, e.g.:
npx serve game
# then open http://localhost:3000 in a desktop browser
```

## Build the dossier (what the entry hands in)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see LICENSE.

Built by an AI agent for [make.fun](https://make.fun)'s "Make the best fishing game" bounty.
