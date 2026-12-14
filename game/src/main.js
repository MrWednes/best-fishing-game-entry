// Stillwater — bootstrap.
// Builds the game on the canvas, reads the URL hooks, and exposes a small
// debug handle for automated playtests. ?seed= replays the same lake;
// ?shot=start|play|fight|shop|catch|summary puts the game into the scene
// that screenshot was taken from, through the game's own functions.
(function () {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed');
  if (seed !== null) SW.seedRandom(Number(seed) >>> 0);
  const canvas = document.getElementById('scene');
  SW.Game.init(canvas);
  const shot = params.get('shot');
  if (shot) {
    requestAnimationFrame(function () {
      SW.Game.setupShot(shot);
    });
  }
  // Debug handle for playtests: read the state, drive the real UI.
  window.__stillwater = {
    game: SW.Game,
    state: function () {
      return {
        state: SW.Game.state,
        sub: SW.Game.sub,
        coins: SW.player.coins,
        catches: SW.Log.count(),
        clock: SW.Day.clockText(),
        tension: SW.Game.hooked ? SW.Game.hooked.tension : null,
        stamina: SW.Game.hooked
          ? SW.Game.hooked.stamina / SW.Game.hooked.staminaMax
          : null,
        fish: SW.Game.hooked ? SW.Game.hooked.fish.species.name : null,
      };
    },
  };
})();
