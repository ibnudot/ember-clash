// Ember Clash — audio.js
// All sound is synthesised with WebAudio oscillators and filtered noise:
// no audio files, no network. Punch thumps, whooshes, a block clink, a
// round bell, a KO boom, and a quiet pentatonic loop under the fight.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});

  var ctx = null;
  var master = null;
  var muted = false;
  var musicOn = false;
  var musicTimer = null;
  var nextNoteAt = 0;
  var beatIndex = 0;

  // A slow, moody loop: low drum roots with a sparse pentatonic pluck.
  var BASS = [110.0, 0, 130.81, 0, 98.0, 0, 146.83, 0];
  var PLUCK = [440.0, 0, 523.25, 0, 0, 587.33, 0, 659.25, 0, 0, 523.25, 0, 493.88, 0, 440.0, 0];
  var BEAT = 0.24;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.42;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    filter.Q.value = 0.8;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  var sounds = {
    jab: function () { noise(0.07, 0.30, 2600); tone(180, 0.08, 'square', 0.12, 90); },
    heavy: function () { noise(0.12, 0.42, 900); tone(120, 0.16, 'sine', 0.35, 45); },
    whiff: function () { noise(0.10, 0.14, 1800); },
    block: function () { tone(1244, 0.06, 'square', 0.10); tone(1864, 0.05, 'square', 0.07, 0, 0.02); },
    jump: function () { tone(300, 0.12, 'sine', 0.10, 560); },
    dash: function () { noise(0.12, 0.16, 3200); },
    special: function () { tone(520, 0.22, 'sawtooth', 0.12, 1560); noise(0.18, 0.16, 3600); },
    hit: function () { noise(0.09, 0.38, 1400); tone(150, 0.12, 'sine', 0.32, 55); },
    ko: function () { tone(90, 0.7, 'sine', 0.5, 30); noise(0.55, 0.5, 500); tone(660, 0.5, 'triangle', 0.10, 110, 0.05); },
    bell: function () { tone(1174, 0.5, 'sine', 0.22); tone(1760, 0.4, 'sine', 0.12, 0, 0.02); },
    round: function () { tone(880, 0.18, 'triangle', 0.18); tone(1318, 0.3, 'triangle', 0.16, 0, 0.12); },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.16, 0, i * 0.13); });
    },
  };

  function scheduleMusic() {
    if (!ctx || muted || !musicOn) return;
    var ahead = 0.25;
    while (nextNoteAt < ctx.currentTime + ahead) {
      var bass = BASS[beatIndex % BASS.length];
      var pluck = PLUCK[beatIndex % PLUCK.length];
      if (bass) tone(bass, BEAT * 1.8, 'triangle', 0.10, 0, nextNoteAt - ctx.currentTime);
      if (pluck) tone(pluck, BEAT * 0.9, 'sine', 0.055, 0, nextNoteAt - ctx.currentTime);
      if (beatIndex % 4 === 0) noise(0.05, 0.05, 6000, nextNoteAt - ctx.currentTime);
      nextNoteAt += BEAT;
      beatIndex += 1;
    }
    musicTimer = window.setTimeout(scheduleMusic, 90);
  }

  Ember.audio = {
    /** Call on the first key press: browsers only let sound start from a gesture. */
    unlock: function () {
      if (ensureContext()) {
        if (musicOn && !musicTimer) {
          nextNoteAt = ctx.currentTime + 0.05;
          scheduleMusic();
        }
      }
    },
    play: function (name) {
      if (!ensureContext()) return;
      var fn = sounds[name];
      if (fn) fn();
    },
    startMusic: function () {
      musicOn = true;
      if (ensureContext() && !musicTimer) {
        nextNoteAt = ctx.currentTime + 0.05;
        scheduleMusic();
      }
    },
    stopMusic: function () {
      musicOn = false;
      if (musicTimer) { window.clearTimeout(musicTimer); musicTimer = null; }
    },
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.42;
      return muted;
    },
    isMuted: function () { return muted; },
  };
})();
