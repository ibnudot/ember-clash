// Ember Clash — shots.js
// The screenshot scenes behind ?shot=title|fight|clash|ko. Each one plays
// the real rules forward from a fresh match for a fixed script of inputs —
// the fighters walk in, trade jabs, cast specials and, in the ko scene,
// one of them falls — so the frame is what a short game really looks like.
// The scripts read the live match (gap, states) so they close distance
// after knockback instead of whiffing at thin air.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var STEP = Ember.STEP;

  function blank() {
    return { move: 0, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  }

  /** Frames until the round intro is over and inputs start to matter. */
  var INTRO_FRAMES = 55;

  function gapOf(match) {
    return Math.abs(match.p2.x - match.p1.x);
  }

  /** Walk toward the other fighter while out of jab range. */
  function closeIn(match, player, it) {
    var me = player === 1 ? match.p1 : match.p2;
    var other = player === 1 ? match.p2 : match.p1;
    if (gapOf(match) > 110) it.move = other.x > me.x ? 1 : -1;
    return it;
  }

  function canAct(fighter) {
    return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block';
  }

  /**
   * One scripted exchange, in frames from the start of the match. Both
   * fighters walk in, trade jabs, and throw a special each.
   */
  function exchangeIntent(match, frame, player) {
    var it = blank();
    if (frame < INTRO_FRAMES) return it;
    var me = player === 1 ? match.p1 : match.p2;
    if (!canAct(me)) return it;
    if (frame < 150) return closeIn(match, player, it);
    if (frame === 155 && player === 1) it.jab = true;
    if (frame === 168 && player === 2) it.jab = true;
    if (frame === 185 && player === 1) it.heavy = true;
    if (frame === 205 && player === 2) it.special = true;
    if (frame === 225 && player === 1) it.jab = true;
    if (frame === 245 && player === 2) it.heavy = true;
    if (frame === 268 && player === 1) it.special = true;
    if (frame >= 250 && frame < 290 && player === 2) it.block = true;
    if (frame === 300 && player === 2) it.jab = true;
    if (frame === 315 && player === 1) it.heavy = true;
    if (it.jab || it.heavy || it.special || it.block) return it;
    return closeIn(match, player, it);
  }

  /** Player 1 presses the attack while player 2 stands and takes it. */
  function bullyIntent(match, frame, player) {
    var it = blank();
    if (frame < INTRO_FRAMES) return it;
    if (player === 2) return it;
    var me = match.p1;
    if (!canAct(me)) return it;
    if (gapOf(match) > 110) return closeIn(match, player, it);
    if (frame % 42 === 0) it.jab = true;
    else if (frame % 126 === 0) it.heavy = true;
    else if (frame % 210 === 0 && me.meter >= Ember.SPECIAL_COST) it.special = true;
    return it;
  }

  /** Walk in and throw heavies until one lands. */
  function clashIntent(match, frame, player) {
    var it = blank();
    if (frame < INTRO_FRAMES) return it;
    var me = player === 1 ? match.p1 : match.p2;
    if (!canAct(me)) return it;
    if (gapOf(match) > 120) return closeIn(match, player, it);
    if (player === 1) it.heavy = true;
    else it.block = frame % 3 !== 0;
    return it;
  }

  function runFrames(match, frames, script) {
    for (var f = 0; f < frames; f += 1) {
      match.step(STEP, script(match, f, 1), script(match, f, 2));
    }
  }

  /**
   * Set `match` to the named scene and return the screen to draw over it.
   * title: the title screen over a fresh match. fight: mid-exchange, both
   * fighters hurt and a special in the air. clash: frozen on a heavy hit,
   * sparks flying. ko: the round just ended, one fighter down.
   */
  function stageShot(name, match) {
    match.reset();
    match.p1.meter = 100;
    match.p2.meter = 100;
    if (name === 'title') {
      return { screen: 'title' };
    }
    if (name === 'ko') {
      for (var f = 0; f < 7200; f += 1) {
        match.step(STEP, bullyIntent(match, f, 1), bullyIntent(match, f, 2));
        if (match.phase === 'roundEnd' && match.roundWinner === match.p1) break;
      }
      return { screen: 'play' };
    }
    if (name === 'clash') {
      // First play the full exchange so both health bars are dented, then
      // keep brawling until a heavy lands and the hitstop freezes the frame.
      runFrames(match, 300, exchangeIntent);
      for (var g = 0; g < 1200; g += 1) {
        match.step(STEP, clashIntent(match, 300 + g, 1), clashIntent(match, 300 + g, 2));
        if (match.hitstop > 0.04 && match.particles.length > 8) break;
        if (match.phase !== 'fight') break;
      }
      return { screen: 'play' };
    }
    // fight: a busy mid-match frame — P2's heavy lands on P1's block.
    runFrames(match, 258, exchangeIntent);
    return { screen: 'play' };
  }

  Ember.stageShot = stageShot;
})();
