// Ember Clash — input.js
// Keyboard state, one object per player. Each frame the match asks for an
// intent: held directions plus the buttons pressed since the last frame, so
// a tap is never lost between frames and a held key never double-fires.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var KEYS = Ember.KEYS;

  var held = {};
  var pressed = {};
  var anyKey = false;

  function onKeyDown(event) {
    var code = event.code;
    if (code === 'Space' || code.indexOf('Arrow') === 0) event.preventDefault();
    if (!event.repeat) pressed[code] = true;
    held[code] = true;
    anyKey = true;
    Ember.audio.unlock();
  }

  function onKeyUp(event) {
    held[event.code] = false;
  }

  function intentFor(map) {
    var move = 0;
    if (held[map.left]) move -= 1;
    if (held[map.right]) move += 1;
    return {
      move: move,
      jump: !!pressed[map.jump],
      block: !!held[map.block],
      jab: !!pressed[map.jab],
      heavy: !!pressed[map.heavy],
      special: !!pressed[map.special],
      dash: !!pressed[map.dash],
    };
  }

  Ember.input = {
    attach: function () {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', function () { held = {}; pressed = {}; });
    },
    /** Both players' intents for this frame; clears the pressed set. */
    takeIntents: function () {
      var out = { p1: intentFor(KEYS.p1), p2: intentFor(KEYS.p2) };
      pressed = {};
      return out;
    },
    confirmPressed: function () {
      var hit = Ember.CONFIRM_KEYS.some(function (c) { return !!pressed[c]; });
      if (hit) pressed = {};
      return hit;
    },
    pausePressed: function () {
      return Ember.PAUSE_KEYS.some(function (c) { return !!pressed[c]; });
    },
    mutePressed: function () {
      return !!pressed.KeyM;
    },
    anyKeyPressed: function () {
      var hit = anyKey;
      anyKey = false;
      return hit;
    },
    clearPressed: function () { pressed = {}; },
  };
})();
