// Ember Clash — config.js
// Every tunable number lives here: the stage, the fighters, the moves and
// the keys, so tuning the game never means hunting through the physics,
// the match logic or the renderer.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});

  /** Fixed simulation step, seconds. The loop advances in these steps. */
  Ember.STEP = 1 / 60;
  /** Logical canvas size; the page scales it to the window. */
  Ember.WIDTH = 1280;
  Ember.HEIGHT = 720;
  /** The floor line fighters stand on. */
  Ember.GROUND_Y = 620;
  /** How far left/right a fighter's centre may go. */
  Ember.ARENA_LEFT = 70;
  Ember.ARENA_RIGHT = 1210;

  Ember.ROUND_TIME = 60;
  Ember.ROUNDS_TO_WIN = 2;
  Ember.MAX_HEALTH = 100;
  Ember.MAX_METER = 100;
  Ember.SPECIAL_COST = 50;
  Ember.GRAVITY = 2400;
  Ember.WALK_SPEED = 300;
  Ember.DASH_SPEED = 780;
  Ember.DASH_TIME = 0.16;
  Ember.JUMP_SPEED = 980;

  /**
   * One move: how long it takes to come out (startup), how long it can hit
   * (active), how long it leaves you open (recovery), how far it reaches,
   * and what it does on hit. Times are seconds.
   */
  Ember.MOVES = {
    jab:     { startup: 0.07, active: 0.08, recovery: 0.14, range: 92,  height: 96, damage: 5,  knockback: 90,  hitstun: 0.28, blockstun: 0.16, meter: 8,  hitstop: 0.05 },
    heavy:   { startup: 0.20, active: 0.10, recovery: 0.34, range: 138, height: 110, damage: 13, knockback: 320, hitstun: 0.50, blockstun: 0.28, meter: 14, hitstop: 0.09 },
    airJab:  { startup: 0.05, active: 0.14, recovery: 0.10, range: 96,  height: 96, damage: 6,  knockback: 140, hitstun: 0.30, blockstun: 0.16, meter: 8,  hitstop: 0.05 },
    special: { startup: 0.16, active: 0.05, recovery: 0.30, range: 0,   height: 0,  damage: 0,  knockback: 0,   hitstun: 0,    blockstun: 0,    meter: 0,  hitstop: 0.04 },
  };
  /** The projectile a special throws. */
  Ember.PROJECTILE = { speed: 620, width: 34, height: 30, damage: 9, knockback: 220, hitstun: 0.38, blockstun: 0.22, chip: 1 };

  /**
   * The two fighters. Same move set, different bodies: Ember the fox is
   * quicker and lighter, Glacier the crane hits harder and reaches further.
   * Silhouette and colour are what tell them apart at a glance.
   */
  Ember.FIGHTERS = [
    {
      id: 'ember',
      name: 'EMBER',
      title: 'the Fox Spark',
      body: '#e8632c', dark: '#a83c14', light: '#ffb347', accent: '#ffd23e',
      skin: '#f7c08a',
      walkSpeed: 320, jumpSpeed: 1020, weight: 1.0,
      width: 62, height: 158,
      jabDamage: 5, heavyDamage: 13, specialName: 'Foxfire',
      specialColor: '#ff7a1a', specialColor2: '#ffd23e',
    },
    {
      id: 'glacier',
      name: 'GLACIER',
      title: 'the Crane Frost',
      body: '#3f8fd2', dark: '#1d4f80', light: '#a8d8ff', accent: '#bfe9ff',
      skin: '#eaf6ff',
      walkSpeed: 285, jumpSpeed: 940, weight: 1.12,
      width: 58, height: 172,
      jabDamage: 6, heavyDamage: 15, specialName: 'Frost Shard',
      specialColor: '#6fd2ff', specialColor2: '#eaf6ff',
    },
  ];

  /** Keyboard layout. Player 1 left side, player 2 right side. */
  Ember.KEYS = {
    p1: {
      left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
      jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', dash: 'KeyQ',
    },
    p2: {
      left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
      jab: 'KeyK', heavy: 'KeyL', special: 'Semicolon', dash: 'Slash',
    },
  };
  Ember.CONFIRM_KEYS = ['Enter', 'Space', 'NumpadEnter'];
  Ember.PAUSE_KEYS = ['KeyP', 'Escape'];

  /** Human-readable control lines shown on the title screen. */
  Ember.CONTROLS_TEXT = [
    'P1  A D move · W jump · S block · Q dash · F jab · G heavy · H Foxfire',
    'P2  ← → move · ↑ jump · ↓ block · / dash · K jab · L heavy · ; Frost Shard',
    'Block to chip damage · meter fills as you fight · 50 meter casts a special',
  ];
})();
