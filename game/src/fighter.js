// Ember Clash — fighter.js
// One fighter: a small state machine over idle, walk, jump, dash, the three
// attacks, block, hitstun and KO. It owns its own physics and its hit and
// hurt boxes; the match only feeds it intents and resolves the hits.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var MOVES = Ember.MOVES;
  var STEP = Ember.STEP;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function createFighter(def, startX, facing) {
    var f = {
      def: def,
      x: startX,
      y: Ember.GROUND_Y,
      vx: 0,
      vy: 0,
      facing: facing,
      onGround: true,
      state: 'intro',
      stateT: 0,
      health: Ember.MAX_HEALTH,
      meter: 0,
      roundsWon: 0,
      attack: null,
      attackHit: false,
      spawnProjectile: false,
      blocking: false,
      walkPhase: 0,
    };

    function startAttack(name) {
      var move = MOVES[name];
      f.state = name;
      f.stateT = 0;
      f.attack = move;
      f.attackHit = false;
      f.vx = 0;
      if (name === 'special') {
        f.meter -= Ember.SPECIAL_COST;
        Ember.audio.play('special');
      } else if (name === 'heavy') {
        Ember.audio.play('whiff');
      } else {
        Ember.audio.play('whiff');
      }
    }

    function canAct() {
      return f.state === 'idle' || f.state === 'walk' || f.state === 'block';
    }

    f.resetForRound = function (startX, facing) {
      f.x = startX;
      f.y = Ember.GROUND_Y;
      f.vx = 0;
      f.vy = 0;
      f.facing = facing;
      f.onGround = true;
      f.state = 'intro';
      f.stateT = 0;
      f.health = Ember.MAX_HEALTH;
      f.attack = null;
      f.attackHit = false;
      f.spawnProjectile = false;
      f.blocking = false;
    };

    /** The rectangle an attack can hit with right now, or null. */
    f.attackBox = function () {
      if (!f.attack || f.attackHit) return null;
      var move = f.attack;
      if (f.stateT < move.startup || f.stateT > move.startup + move.active) return null;
      if (move.range === 0) return null;
      var front = f.x + f.facing * (f.def.width / 2);
      var x0 = f.facing > 0 ? front : front - move.range;
      var top = f.y - move.height;
      return { x: x0, y: top, w: move.range, h: move.height, move: move, name: f.state };
    };

    /** The body rectangle that can be hit. Crouching behind a block is shorter. */
    f.hurtBox = function () {
      var h = f.state === 'block' ? f.def.height * 0.78 : f.def.height;
      return { x: f.x - f.def.width / 2, y: f.y - h, w: f.def.width, h: h };
    };

    /**
     * Apply a hit. Returns 'ko' when this fighter falls, 'blocked' when the
     * block held, 'hit' otherwise. Damage, knockback and stun all come from
     * the move that landed; blocking chips 1 and never KOs.
     */
    f.takeHit = function (move, fromX, isProjectile) {
      if (f.state === 'ko') return 'none';
      var dir = f.x >= fromX ? 1 : -1;
      if (f.blocking && f.onGround && f.state !== 'hitstun') {
        var chip = isProjectile ? Ember.PROJECTILE.chip : 1;
        f.health = Math.max(1, f.health - chip);
        f.state = 'blockstun';
        f.stateT = 0;
        f.stunT = isProjectile ? Ember.PROJECTILE.blockstun : move.blockstun;
        f.vx = dir * move.knockback * 0.35;
        f.meter = Math.min(Ember.MAX_METER, f.meter + 3);
        Ember.audio.play('block');
        return 'blocked';
      }
      var dmg = move.damage;
      f.health -= dmg;
      f.meter = Math.min(Ember.MAX_METER, f.meter + 5);
      f.vx = dir * move.knockback / f.def.weight;
      if (f.health <= 0) {
        f.health = 0;
        f.state = 'ko';
        f.stateT = 0;
        f.vy = -260;
        f.onGround = false;
        return 'ko';
      }
      f.state = 'hitstun';
      f.stateT = 0;
      f.stunT = move.hitstun;
      Ember.audio.play('hit');
      return 'hit';
    };

    f.isDown = function () { return f.state === 'ko'; };
    f.isAttacking = function () { return f.state === 'jab' || f.state === 'heavy' || f.state === 'special' || f.state === 'airjab'; };

    f.update = function (dt, intent, opponentX) {
      f.stateT += dt;
      f.spawnProjectile = false;

      // Always face the other fighter while free to act.
      if (canAct() || f.state === 'intro') f.facing = opponentX >= f.x ? 1 : -1;

      switch (f.state) {
        case 'intro':
          if (f.stateT > 0.7) { f.state = 'idle'; f.stateT = 0; }
          break;
        case 'idle':
        case 'walk':
        case 'block': {
          f.blocking = !!intent.block && f.onGround;
          if (f.blocking) {
            f.state = 'block';
            f.vx = 0;
          } else if (intent.dash && f.onGround) {
            f.state = 'dash';
            f.stateT = 0;
            f.vx = f.facing * Ember.DASH_SPEED;
            Ember.audio.play('dash');
          } else if (intent.jump && f.onGround) {
            f.vy = -f.def.jumpSpeed;
            f.onGround = false;
            f.state = 'jump';
            f.stateT = 0;
            Ember.audio.play('jump');
          } else if (intent.special && f.meter >= Ember.SPECIAL_COST && f.onGround) {
            startAttack('special');
          } else if (intent.heavy && f.onGround) {
            startAttack('heavy');
          } else if (intent.jab && f.onGround) {
            startAttack('jab');
          } else if (intent.move !== 0 && f.onGround) {
            f.state = 'walk';
            f.vx = intent.move * f.def.walkSpeed;
            f.walkPhase += dt * 11;
          } else {
            f.state = 'idle';
            f.vx = 0;
          }
          break;
        }
        case 'jump':
          if (intent.jab && !f.attackHit) { startAttack('airjab'); break; }
          if (intent.move !== 0) f.vx = clamp(f.vx + intent.move * 1400 * dt, -f.def.walkSpeed, f.def.walkSpeed);
          break;
        case 'dash':
          if (f.stateT > Ember.DASH_TIME) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
          break;
        case 'jab':
        case 'heavy':
        case 'airjab': {
          var m = f.attack;
          if (f.state === 'special') break;
          if (f.stateT > m.startup + m.active + m.recovery) {
            f.state = f.onGround ? 'idle' : 'jump';
            f.stateT = 0;
            f.attack = null;
          }
          break;
        }
        case 'special': {
          var sm = f.attack;
          if (!f.attackHit && f.stateT >= sm.startup) {
            f.attackHit = true;
            f.spawnProjectile = true;
          }
          if (f.stateT > sm.startup + sm.active + sm.recovery) {
            f.state = 'idle';
            f.stateT = 0;
            f.attack = null;
          }
          break;
        }
        case 'hitstun':
        case 'blockstun':
          if (f.stateT > f.stunT) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
          break;
        case 'ko':
        case 'win':
          f.vx = 0;
          break;
        default:
          break;
      }

      // Physics: gravity, ground, arena walls. Knockback decays on the ground.
      if (!f.onGround) f.vy += Ember.GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.y >= Ember.GROUND_Y) {
        if (!f.onGround && f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
        if (!f.onGround && f.state === 'airjab') { f.state = 'idle'; f.stateT = 0; f.attack = null; }
        f.y = Ember.GROUND_Y;
        f.vy = 0;
        f.onGround = true;
      }
      if (f.onGround && (f.state === 'hitstun' || f.state === 'blockstun')) f.vx *= Math.pow(0.02, dt);
      f.x = clamp(f.x, Ember.ARENA_LEFT, Ember.ARENA_RIGHT);
    };

    return f;
  }

  Ember.createFighter = createFighter;
})();
