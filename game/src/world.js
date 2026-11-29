// Ember Clash — world.js
// The match: two fighters, a 60-second clock, best of three rounds. It
// steps the fighters, resolves every attack and projectile against the
// other fighter's hurt box, and owns the juice — hitstop, screen shake,
// sparks, dust and drifting petals. Nothing here draws; render.js does.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var MOVES = Ember.MOVES;
  var PROJECTILE = Ember.PROJECTILE;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function createMatch() {
    var m = {
      p1: Ember.createFighter(Ember.FIGHTERS[0], 380, 1),
      p2: Ember.createFighter(Ember.FIGHTERS[1], 900, -1),
      round: 1,
      timer: Ember.ROUND_TIME,
      phase: 'intro', // intro | fight | roundEnd | matchEnd
      phaseT: 0,
      roundWinner: null,
      matchWinner: null,
      projectiles: [],
      particles: [],
      petals: [],
      hitstop: 0,
      shake: 0,
      timeScale: 1,
      slowT: 0,
      totalTime: 0,
    };

    for (var i = 0; i < 26; i += 1) {
      m.petals.push({
        x: Math.random() * Ember.WIDTH, y: Math.random() * Ember.HEIGHT,
        s: 3 + Math.random() * 5, vy: 14 + Math.random() * 22,
        sway: Math.random() * Math.PI * 2, swaySpeed: 0.6 + Math.random() * 1.2,
        pink: Math.random() < 0.6,
      });
    }

    function burst(x, y, color, n, speed) {
      for (var i = 0; i < n; i += 1) {
        var a = Math.random() * Math.PI * 2;
        var v = speed * (0.4 + Math.random() * 0.8);
        m.particles.push({
          x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
          life: 0.28 + Math.random() * 0.22, t: 0, color: color,
          size: 3 + Math.random() * 5, spark: true,
        });
      }
    }

    function dust(x, y, n) {
      for (var i = 0; i < n; i += 1) {
        m.particles.push({
          x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 6,
          vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 50,
          life: 0.4 + Math.random() * 0.2, t: 0, color: '#c9b18a',
          size: 4 + Math.random() * 5, spark: false,
        });
      }
    }

    function startRound() {
      m.p1.resetForRound(380, 1);
      m.p2.resetForRound(900, -1);
      m.timer = Ember.ROUND_TIME;
      m.phase = 'intro';
      m.phaseT = 0;
      m.projectiles = [];
      m.roundWinner = null;
      Ember.audio.play('round');
    }

    function endRound(winner, loser) {
      m.phase = 'roundEnd';
      m.phaseT = 0;
      m.roundWinner = winner;
      winner.roundsWon += 1;
      winner.state = 'win';
      winner.stateT = 0;
      loser.state = loser.isDown() ? 'ko' : 'idle';
      m.projectiles = [];
      if (winner.roundsWon >= Ember.ROUNDS_TO_WIN) {
        m.matchWinner = winner;
        m.phase = 'matchEnd';
        Ember.audio.play('win');
      } else {
        Ember.audio.play('bell');
      }
    }

    function timeoutWinner() {
      if (m.p1.health === m.p2.health) return null;
      return m.p1.health > m.p2.health ? m.p1 : m.p2;
    }

    /** Attack damage, by the attacker's own body: Glacier hits a touch harder. */
    function moveFor(attacker, stateName) {
      var base = MOVES[stateName];
      var move = {};
      for (var k in base) move[k] = base[k];
      if (stateName === 'jab') move.damage = attacker.def.jabDamage;
      if (stateName === 'heavy') move.damage = attacker.def.heavyDamage;
      return move;
    }

    function resolveAttack(attacker, defender) {
      var box = attacker.attackBox();
      if (!box) return;
      // The attacker's box was built from the shared move; re-price it.
      var move = moveFor(attacker, box.name);
      box.move = move;
      var hurt = defender.hurtBox();
      if (!rectsOverlap(box, hurt)) return;
      attacker.attackHit = true;
      attacker.meter = Math.min(Ember.MAX_METER, attacker.meter + move.meter);
      var hitX = attacker.facing > 0 ? box.x + box.w : box.x;
      var hitY = box.y + box.h * 0.45;
      var result = defender.takeHit(move, attacker.x, false);
      if (result === 'blocked') {
        burst(hitX, hitY, '#bfe9ff', 6, 160);
        m.hitstop = Math.max(m.hitstop, 0.03);
        m.shake = Math.max(m.shake, 3);
      } else if (result === 'hit') {
        burst(hitX, hitY, attacker.def.accent, 14, 320);
        burst(hitX, hitY, '#ffffff', 5, 200);
        m.hitstop = Math.max(m.hitstop, move.hitstop);
        m.shake = Math.max(m.shake, box.name === 'heavy' ? 9 : 5);
      } else if (result === 'ko') {
        burst(hitX, hitY, attacker.def.accent, 26, 420);
        burst(hitX, hitY, '#ffffff', 10, 260);
        m.hitstop = 0.12;
        m.shake = 14;
        m.slowT = 1.1;
        Ember.audio.play('ko');
        endRound(attacker, defender);
      }
    }

    function resolveProjectiles(dt) {
      for (var i = m.projectiles.length - 1; i >= 0; i -= 1) {
        var pr = m.projectiles[i];
        pr.x += pr.dir * PROJECTILE.speed * dt;
        pr.t += dt;
        var target = pr.owner === m.p1 ? m.p2 : m.p1;
        var hurt = target.hurtBox();
        var box = { x: pr.x - PROJECTILE.width / 2, y: pr.y - PROJECTILE.height / 2, w: PROJECTILE.width, h: PROJECTILE.height };
        if (rectsOverlap(box, hurt)) {
          var move = { damage: PROJECTILE.damage, knockback: PROJECTILE.knockback, hitstun: PROJECTILE.hitstun, blockstun: PROJECTILE.blockstun };
          var result = target.takeHit(move, pr.x, true);
          burst(pr.x, pr.y, pr.color, 16, 300);
          m.hitstop = Math.max(m.hitstop, 0.06);
          m.shake = Math.max(m.shake, 6);
          if (result === 'ko') {
            m.slowT = 1.1;
            Ember.audio.play('ko');
            endRound(pr.owner, target);
          }
          m.projectiles.splice(i, 1);
          continue;
        }
        if (pr.x < 20 || pr.x > Ember.WIDTH - 20 || pr.t > 3) m.projectiles.splice(i, 1);
      }
    }

    function castSpecial(fighter) {
      var y = fighter.y - fighter.def.height * 0.62;
      m.projectiles.push({
        x: fighter.x + fighter.facing * (fighter.def.width / 2 + 22),
        y: y, dir: fighter.facing, t: 0,
        color: fighter.def.specialColor, color2: fighter.def.specialColor2,
        owner: fighter,
      });
    }

    m.reset = function () {
      m.p1.roundsWon = 0;
      m.p2.roundsWon = 0;
      m.round = 1;
      m.matchWinner = null;
      startRound();
    };

    m.step = function (dt, in1, in2) {
      m.totalTime += dt;
      // Petals drift in every phase; particles fade even during hitstop.
      for (var i = 0; i < m.petals.length; i += 1) {
        var pt = m.petals[i];
        pt.y += pt.vy * dt;
        pt.sway += pt.swaySpeed * dt;
        pt.x += Math.sin(pt.sway) * 18 * dt;
        if (pt.y > Ember.HEIGHT + 10) { pt.y = -10; pt.x = Math.random() * Ember.WIDTH; }
      }
      for (var j = m.particles.length - 1; j >= 0; j -= 1) {
        var pa = m.particles[j];
        pa.t += dt;
        pa.x += pa.vx * dt;
        pa.y += pa.vy * dt;
        if (pa.spark) pa.vy += 500 * dt;
        if (pa.t >= pa.life) m.particles.splice(j, 1);
      }
      if (m.shake > 0) m.shake = Math.max(0, m.shake - 40 * dt);

      if (m.hitstop > 0) {
        m.hitstop -= dt;
        return;
      }
      var scale = 1;
      if (m.slowT > 0) {
        m.slowT -= dt;
        scale = 0.35;
      }
      m.timeScale = scale;
      var sdt = dt * scale;

      if (m.phase === 'intro') {
        m.phaseT += sdt;
        m.p1.update(sdt, { move: 0 }, m.p2.x);
        m.p2.update(sdt, { move: 0 }, m.p1.x);
        if (m.phaseT > 0.9) { m.phase = 'fight'; m.phaseT = 0; Ember.audio.play('bell'); }
        return;
      }
      if (m.phase === 'roundEnd') {
        m.phaseT += sdt;
        m.p1.update(sdt, { move: 0 }, m.p2.x);
        m.p2.update(sdt, { move: 0 }, m.p1.x);
        if (m.phaseT > 2.2) {
          m.round += 1;
          startRound();
        }
        return;
      }
      if (m.phase === 'matchEnd') {
        m.phaseT += sdt;
        m.p1.update(sdt, { move: 0 }, m.p2.x);
        m.p2.update(sdt, { move: 0 }, m.p1.x);
        return;
      }

      // Fight phase.
      m.phaseT += sdt;
      m.timer -= sdt;
      m.p1.update(sdt, in1, m.p2.x);
      m.p2.update(sdt, in2, m.p1.x);
      if (m.p1.spawnProjectile) castSpecial(m.p1);
      if (m.p2.spawnProjectile) castSpecial(m.p2);

      // Keep the fighters from walking through each other.
      var minGap = (m.p1.def.width + m.p2.def.width) / 2 - 6;
      var gap = m.p2.x - m.p1.x;
      if (Math.abs(gap) < minGap) {
        var push = (minGap - Math.abs(gap)) / 2;
        var dir = gap >= 0 ? 1 : -1;
        m.p1.x -= dir * push;
        m.p2.x += dir * push;
      }

      resolveAttack(m.p1, m.p2);
      resolveAttack(m.p2, m.p1);
      resolveProjectiles(sdt);

      if (m.phase === 'fight' && m.timer <= 0) {
        m.timer = 0;
        var winner = timeoutWinner();
        if (winner) endRound(winner, winner === m.p1 ? m.p2 : m.p1);
        else {
          // A drawn round: replay it, nobody takes the round.
          m.phase = 'roundEnd';
          m.phaseT = 0;
          m.roundWinner = null;
          Ember.audio.play('bell');
        }
      }
    };

    m.reset();
    return m;
  }

  Ember.createMatch = createMatch;
})();
