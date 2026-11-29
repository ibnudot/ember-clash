// Ember Clash — main.js
// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, fight, paused and match over.
//
// ?shot=title|fight|clash|ko stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var STEP = Ember.STEP;

  /** The longest frame the loop catches up on; a longer stall is dropped. */
  var MAX_FRAME = 0.25;

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');

  var canvas = document.getElementById('game');
  var status = document.getElementById('status');
  var match = Ember.createMatch();
  var renderer = Ember.createRenderer(canvas);
  renderer.resize();
  window.addEventListener('resize', renderer.resize);
  Ember.input.attach();

  function announce(message) {
    status.textContent = message;
  }

  function runShot(name) {
    var scene = Ember.stageShot(name, match);
    // Keep repainting: a screenshot tool may resize the window after load,
    // and resizing a canvas clears it, so a one-off paint would go blank.
    function paint() {
      renderer.draw(match, scene.screen);
      window.__shotReady = true;
      requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  }

  function runGame() {
    var screen = 'title';
    var accumulator = 0;
    var last = performance.now();

    function startMatch() {
      match.reset();
      screen = 'play';
      Ember.audio.startMusic();
      announce('Round 1. Ember versus Glacier. Fight!');
    }

    function handleActions() {
      if (Ember.input.mutePressed()) {
        var muted = Ember.audio.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
      }
      if (Ember.input.confirmPressed()) {
        if (screen === 'title' || (screen === 'play' && match.phase === 'matchEnd')) startMatch();
        return;
      }
      if (Ember.input.pausePressed()) {
        if (screen === 'play' && match.phase === 'fight') {
          screen = 'paused';
          announce('Paused.');
        } else if (screen === 'paused') {
          screen = 'play';
          announce('Playing.');
        }
      }
    }

    function step() {
      if (screen !== 'play') return;
      var intents = Ember.input.takeIntents();
      match.step(STEP, intents.p1, intents.p2);
      if (match.phase === 'roundEnd' && match.roundWinner) {
        announce(match.roundWinner.def.name + ' takes round ' + match.round + '.');
      }
      if (match.phase === 'matchEnd' && match.matchWinner) {
        announce(match.matchWinner.def.name + ' wins the match!');
      }
    }

    function frame(now) {
      requestAnimationFrame(frame);
      accumulator += Math.min((now - last) / 1000, MAX_FRAME);
      last = now;
      handleActions();
      if (screen === 'play') {
        while (accumulator >= STEP) {
          step();
          accumulator -= STEP;
        }
      } else {
        accumulator = 0;
        // The title screen still drifts: petals fall behind the menu.
        match.step(STEP, { move: 0 }, { move: 0 });
      }
      renderer.draw(match, screen);
    }

    // Leaving the tab pauses a running fight rather than letting the clock run.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && match.phase === 'fight') {
        screen = 'paused';
        announce('Paused.');
      }
    });

    announce('Ember Clash. Two players, one screen. Press Enter to fight.');
    requestAnimationFrame(frame);
  }

  if (shot) runShot(shot);
  else runGame();
})();
