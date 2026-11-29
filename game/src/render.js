// Ember Clash — render.js
// Everything the eye sees: the lantern-lit bamboo stage, the two fighters
// drawn as code (no image files), the health and meter bars, hit sparks,
// projectiles and dust, and the title, pause and winner screens.
(function () {
  'use strict';
  var Ember = window.Ember || (window.Ember = {});
  var W = Ember.WIDTH;
  var H = Ember.HEIGHT;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function star(ctx, x, y, r, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < points * 2; i += 1) {
      var a = (i * Math.PI) / points - Math.PI / 2;
      var rad = i % 2 === 0 ? r : r * 0.38;
      var px = x + Math.cos(a) * rad;
      var py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function limb(ctx, x0, y0, x1, y1, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function createRenderer(canvas) {
    var ctx = canvas.getContext('2d');

    function resize() {
      var scale = Math.min(window.innerWidth / W, window.innerHeight / H);
      canvas.width = Math.round(W * scale * (window.devicePixelRatio || 1));
      canvas.height = Math.round(H * scale * (window.devicePixelRatio || 1));
      canvas.style.width = Math.round(W * scale) + 'px';
      canvas.style.height = Math.round(H * scale) + 'px';
    }

    function drawStage(t) {
      // Dusk sky.
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1d2140');
      sky.addColorStop(0.55, '#59355e');
      sky.addColorStop(0.85, '#c65a3c');
      sky.addColorStop(1, '#3a2430');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Moon and its glow.
      var glow = ctx.createRadialGradient(1060, 120, 10, 1060, 120, 150);
      glow.addColorStop(0, 'rgba(255, 240, 200, 0.85)');
      glow.addColorStop(0.25, 'rgba(255, 220, 160, 0.25)');
      glow.addColorStop(1, 'rgba(255, 220, 160, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(880, -40, 360, 320);
      ctx.fillStyle = '#ffedc2';
      ctx.beginPath();
      ctx.arc(1060, 120, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 180, 120, 0.5)';
      ctx.beginPath();
      ctx.arc(1042, 108, 10, 0, Math.PI * 2);
      ctx.arc(1076, 136, 7, 0, Math.PI * 2);
      ctx.fill();
      // Distant hills.
      ctx.fillStyle = '#2c2340';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(320, 420, 640, 500);
      ctx.quadraticCurveTo(960, 570, 1280, 470);
      ctx.lineTo(1280, 720);
      ctx.lineTo(0, 720);
      ctx.closePath();
      ctx.fill();
      // Torii gate, centre-back.
      ctx.fillStyle = '#8c2f26';
      ctx.fillRect(560, 300, 160, 18);
      ctx.fillRect(575, 330, 130, 12);
      ctx.fillStyle = '#6e231d';
      ctx.fillRect(588, 318, 14, 190);
      ctx.fillRect(678, 318, 14, 190);
      ctx.fillStyle = '#d8a24a';
      ctx.fillRect(552, 292, 176, 10);
      // Bamboo stalks left and right.
      drawBamboo(60, 300, 1.0, t);
      drawBamboo(120, 360, 0.8, t + 1.3);
      drawBamboo(1180, 280, 1.05, t + 0.6);
      drawBamboo(1230, 350, 0.85, t + 2.1);
      // Paper lanterns on strings.
      drawLantern(300, 150, t);
      drawLantern(980, 130, t + 0.9);
      drawLantern(640, 110, t + 1.7);
      // Ground: stone path and grass.
      var ground = ctx.createLinearGradient(0, 560, 0, H);
      ground.addColorStop(0, '#4a3a2c');
      ground.addColorStop(0.25, '#3d2f24');
      ground.addColorStop(1, '#241a12');
      ctx.fillStyle = ground;
      ctx.fillRect(0, 560, W, H - 560);
      ctx.fillStyle = 'rgba(216, 162, 74, 0.25)';
      ctx.fillRect(0, 560, W, 4);
      ctx.fillStyle = '#5d4a35';
      for (var i = 0; i < 14; i += 1) {
        var gx = ((i * 173) % 1280);
        ctx.fillRect(gx, 596 + ((i * 37) % 90), 60, 5);
      }
      // Grass tufts.
      ctx.strokeStyle = '#5f7a3a';
      ctx.lineWidth = 2;
      for (var j = 0; j < 22; j += 1) {
        var tx = (j * 59 + 23) % 1280;
        var ty = 566 + ((j * 53) % 140);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 4, ty - 12);
        ctx.moveTo(tx + 4, ty);
        ctx.lineTo(tx + 7, ty - 10);
        ctx.stroke();
      }
    }

    function drawBamboo(x, baseY, s, t) {
      var sway = Math.sin(t * 0.7 + x) * 4;
      ctx.strokeStyle = '#3f6b34';
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(x, baseY + 220);
      ctx.quadraticCurveTo(x + sway, baseY, x + sway * 1.6, 40);
      ctx.stroke();
      ctx.strokeStyle = '#557f43';
      ctx.lineWidth = 2 * s;
      for (var i = 0; i < 5; i += 1) {
        var y = baseY + 180 - i * 90;
        ctx.beginPath();
        ctx.moveTo(x - 7 * s, y);
        ctx.lineTo(x + 7 * s, y);
        ctx.stroke();
      }
      // Leaves.
      ctx.fillStyle = '#4d7a3e';
      for (var k = 0; k < 6; k += 1) {
        var lx = x + sway * 1.4 + (k % 2 === 0 ? -14 : 12);
        var ly = 70 + k * 42;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 16, 5, k % 2 === 0 ? -0.6 : 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawLantern(x, y, t) {
      var swing = Math.sin(t * 1.1 + x * 0.01) * 6;
      ctx.strokeStyle = '#2a1c12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 60);
      ctx.lineTo(x + swing, y);
      ctx.stroke();
      var glow = ctx.createRadialGradient(x + swing, y + 26, 4, x + swing, y + 26, 60);
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
      glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + swing - 60, y - 34, 120, 120);
      ctx.fillStyle = '#e8543f';
      ctx.beginPath();
      ctx.ellipse(x + swing, y + 26, 26, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7c948';
      ctx.fillRect(x + swing - 26, y + 14, 52, 5);
      ctx.fillRect(x + swing - 26, y + 32, 52, 5);
      ctx.fillStyle = '#7a2a1d';
      ctx.fillRect(x + swing - 10, y - 12, 20, 8);
      ctx.fillRect(x + swing - 10, y + 56, 20, 8);
    }

    function drawPetals(match) {
      for (var i = 0; i < match.petals.length; i += 1) {
        var p = match.petals[i];
        ctx.fillStyle = p.pink ? 'rgba(255, 170, 200, 0.75)' : 'rgba(255, 230, 240, 0.6)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.s, p.s * 0.55, Math.sin(p.sway) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawFighter(f, t) {
      var d = f.def;
      var h = d.height;
      var s = h / 172; // scale to the crane's height
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.facing, 1);
      // Shadow.
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 46 * s, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      var bob = f.state === 'idle' || f.state === 'intro' ? Math.sin(t * 3 + f.x) * 2 : 0;
      var crouch = f.state === 'block' || f.state === 'blockstun' ? 14 : 0;
      var lean = 0;
      if (f.state === 'dash') lean = 0.22;
      if (f.state === 'hitstun' || f.state === 'blockstun') lean = -0.18;
      if (f.state === 'walk') lean = 0.08;
      ctx.translate(0, -crouch + bob * 0.4);
      ctx.rotate(lean);

      if (f.state === 'ko') {
        drawKO(f, d, s);
        ctx.restore();
        return;
      }

      var attackP = 0;
      if (f.isAttacking() && f.attack) {
        var mv = f.attack;
        attackP = Math.min(1, Math.max(0, (f.stateT - mv.startup) / mv.active));
        if (f.stateT < mv.startup) attackP = f.stateT / mv.startup * 0.3;
      }
      var air = !f.onGround;

      // Back leg, back arm.
      var legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
      var legSwing2 = f.state === 'walk' ? -Math.sin(f.walkPhase) * 16 : 0;
      if (f.state === 'heavy') {
        // Roundhouse: the back leg sweeps out high.
        limb(ctx, -6 * s, -78 * s, -14 * s + attackP * -30 * s, -30 * s, 11 * s, d.dark);
        limb(ctx, -6 * s, -78 * s, 30 * s + attackP * 78 * s, -58 * s - attackP * 22 * s, 12 * s, d.body);
      } else {
        limb(ctx, -8 * s, -78 * s, -16 * s + legSwing2, -2 * s, 11 * s, d.dark);
        limb(ctx, 4 * s, -78 * s, 12 * s + legSwing, -2 * s, 11 * s, d.body);
      }
      // Tail (fox) or wing (crane), behind the body.
      if (d.id === 'ember') {
        ctx.fillStyle = d.light;
        ctx.beginPath();
        ctx.moveTo(-14 * s, -110 * s);
        ctx.quadraticCurveTo(-58 * s, -120 * s + Math.sin(t * 4) * 4, -52 * s, -72 * s);
        ctx.quadraticCurveTo(-34 * s, -84 * s, -16 * s, -88 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3e0';
        ctx.beginPath();
        ctx.moveTo(-50 * s, -76 * s);
        ctx.quadraticCurveTo(-58 * s, -104 * s, -44 * s, -112 * s);
        ctx.quadraticCurveTo(-40 * s, -92 * s, -34 * s, -82 * s);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = d.light;
        ctx.beginPath();
        ctx.moveTo(-12 * s, -118 * s);
        ctx.quadraticCurveTo(-52 * s, -108 * s + Math.sin(t * 3) * 5, -46 * s, -66 * s);
        ctx.quadraticCurveTo(-28 * s, -84 * s, -14 * s, -92 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Torso.
      ctx.fillStyle = d.body;
      rr(ctx, -24 * s, -128 * s, 48 * s, 56 * s, 14 * s);
      ctx.fill();
      ctx.fillStyle = d.dark;
      ctx.fillRect(-24 * s, -96 * s, 48 * s, 6 * s);
      // Belt / sash.
      ctx.fillStyle = d.accent;
      ctx.fillRect(-24 * s, -82 * s, 48 * s, 7 * s);

      // Head.
      var hy = -146 * s;
      if (d.id === 'ember') {
        // Fox ears.
        ctx.fillStyle = d.body;
        ctx.beginPath();
        ctx.moveTo(-18 * s, hy + 6 * s);
        ctx.lineTo(-22 * s, hy - 22 * s);
        ctx.lineTo(-6 * s, hy - 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(6 * s, hy - 4 * s);
        ctx.lineTo(20 * s, hy - 22 * s);
        ctx.lineTo(18 * s, hy + 6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = d.light;
        ctx.beginPath();
        ctx.moveTo(-16 * s, hy + 2 * s);
        ctx.lineTo(-18 * s, hy - 12 * s);
        ctx.lineTo(-10 * s, hy - 2 * s);
        ctx.closePath();
        ctx.fill();
        // Headband.
        ctx.fillStyle = '#ffd23e';
        ctx.fillRect(-20 * s, hy - 2 * s, 40 * s, 5 * s);
      } else {
        // Crane crest + long beak.
        ctx.fillStyle = '#e8543f';
        ctx.beginPath();
        ctx.ellipse(0, hy - 14 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.moveTo(8 * s, hy - 18 * s);
        ctx.quadraticCurveTo(20 * s, hy - 30 * s, 4 * s, hy - 30 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(0, hy, 19 * s, 0, Math.PI * 2);
      ctx.fill();
      if (d.id === 'glacier') {
        // Beak.
        ctx.fillStyle = '#f7c948';
        ctx.beginPath();
        ctx.moveTo(14 * s, hy - 4 * s);
        ctx.lineTo(38 * s, hy + 2 * s);
        ctx.lineTo(14 * s, hy + 7 * s);
        ctx.closePath();
        ctx.fill();
      } else {
        // Fox muzzle.
        ctx.fillStyle = '#fff3e0';
        ctx.beginPath();
        ctx.ellipse(10 * s, hy + 6 * s, 10 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2a1c12';
        ctx.beginPath();
        ctx.arc(18 * s, hy + 2 * s, 3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Eye.
      ctx.fillStyle = '#1d1420';
      var eyeX = d.id === 'glacier' ? 8 * s : 7 * s;
      ctx.beginPath();
      ctx.arc(eyeX, hy - 3 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();

      // Arms. The front arm is the one that punches, casts and guards.
      var guardX = 26 * s;
      var guardY = -104 * s;
      if (f.state === 'jab' || f.state === 'airjab') {
        var reach = 34 * s + attackP * 52 * s;
        limb(ctx, 10 * s, -112 * s, reach, -108 * s + attackP * 4 * s, 10 * s, d.skin);
        ctx.fillStyle = d.body;
        ctx.beginPath();
        ctx.arc(reach, -106 * s, 8 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.state === 'special') {
        var glowR = 10 * s + attackP * 14 * s;
        var g = ctx.createRadialGradient(guardX + 16 * s, guardY, 2, guardX + 16 * s, guardY, glowR + 18);
        g.addColorStop(0, d.specialColor2);
        g.addColorStop(0.5, d.specialColor);
        g.addColorStop(1, 'rgba(255, 122, 26, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(guardX + 16 * s, guardY, glowR + 18, 0, Math.PI * 2);
        ctx.fill();
        limb(ctx, 8 * s, -112 * s, guardX + 12 * s, guardY, 10 * s, d.skin);
      } else if (f.state === 'block' || f.state === 'blockstun') {
        limb(ctx, 8 * s, -112 * s, guardX, -118 * s, 10 * s, d.skin);
        limb(ctx, 8 * s, -104 * s, guardX - 2 * s, -92 * s, 10 * s, d.skin);
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(guardX, -105 * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.state === 'win') {
        limb(ctx, 8 * s, -112 * s, 34 * s, -168 * s, 10 * s, d.skin);
        limb(ctx, -8 * s, -112 * s, -26 * s, -140 * s, 10 * s, d.dark);
      } else {
        // Guard: both fists up.
        limb(ctx, 8 * s, -112 * s, guardX - 2 * s, -100 * s, 10 * s, d.skin);
        limb(ctx, -8 * s, -112 * s, -2 * s, -96 * s, 10 * s, d.dark);
      }
      // Back arm, always a little behind.
      limb(ctx, -8 * s, -112 * s, -20 * s, -88 * s, 9 * s, d.dark);

      ctx.restore();
    }

    function drawKO(f, d, s) {
      // Lying flat, stars circling.
      ctx.fillStyle = d.body;
      rr(ctx, -70 * s, -26 * s, 140 * s, 30 * s, 12 * s);
      ctx.fill();
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(78 * s, -14 * s, 17 * s, 0, Math.PI * 2);
      ctx.fill();
      if (d.id === 'ember') {
        ctx.fillStyle = d.body;
        ctx.beginPath();
        ctx.moveTo(66 * s, -28 * s);
        ctx.lineTo(58 * s, -48 * s);
        ctx.lineTo(74 * s, -32 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#1d1420';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(70 * s, -18 * s);
      ctx.lineTo(78 * s, -10 * s);
      ctx.moveTo(78 * s, -18 * s);
      ctx.lineTo(70 * s, -10 * s);
      ctx.stroke();
    }

    function drawProjectile(pr, t) {
      var pulse = 1 + Math.sin(t * 18) * 0.12;
      var g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 26 * pulse);
      g.addColorStop(0, pr.color2);
      g.addColorStop(0.45, pr.color);
      g.addColorStop(1, 'rgba(255, 122, 26, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color2;
      ctx.beginPath();
      ctx.arc(pr.x - pr.dir * 4, pr.y, 9 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Trail.
      ctx.fillStyle = pr.color;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(pr.x - pr.dir * 26, pr.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function drawParticles(match) {
      for (var i = 0; i < match.particles.length; i += 1) {
        var p = match.particles[i];
        var a = 1 - p.t / p.life;
        if (p.spark) {
          star(ctx, p.x, p.y, p.size * (0.6 + a * 0.6), 4, p.color);
        } else {
          ctx.globalAlpha = a * 0.6;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    function healthBar(x, y, w, h, frac, flip, color) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
      ctx.fill();
      ctx.fillStyle = '#3a1520';
      ctx.fillRect(x, y, w, h);
      var fw = Math.max(0, w * frac);
      var grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, '#7ee081');
      grad.addColorStop(0.6, '#f7c948');
      grad.addColorStop(1, '#e8543f');
      ctx.fillStyle = grad;
      if (flip) ctx.fillRect(x + w - fw, y, fw, h);
      else ctx.fillRect(x, y, fw, h);
      // Low-health flash.
      if (frac < 0.25) {
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.25 + 0.2 * Math.sin(Date.now() / 120)) + ')';
        ctx.fillRect(flip ? x + w - fw : x, y, fw, h);
      }
      ctx.fillStyle = color;
      ctx.fillRect(x - 2, y - 2, 3, h + 4);
    }

    function drawHUD(match, screen) {
      var t = match.totalTime;
      // Health bars.
      ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ff8a4a';
      ctx.fillText('EMBER', 60, 52);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6fd2ff';
      ctx.fillText('GLACIER', 1220, 52);
      healthBar(60, 62, 480, 22, match.p1.health / Ember.MAX_HEALTH, false, '#e8632c');
      healthBar(740, 62, 480, 22, match.p2.health / Ember.MAX_HEALTH, true, '#3f8fd2');
      // Round pips.
      for (var i = 0; i < Ember.ROUNDS_TO_WIN; i += 1) {
        ctx.fillStyle = i < match.p1.roundsWon ? '#ffd23e' : 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(66 + i * 26, 104, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i < match.p2.roundsWon ? '#ffd23e' : 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(1214 - i * 26, 104, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Timer.
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.arc(640, 74, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d8a24a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(640, 74, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = match.timer <= 10 ? '#ff5a4a' : '#ffe9c4';
      ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(match.timer)), 640, 84);
      // Meter bars.
      meterBar(60, 668, 300, match.p1, '#ff7a1a');
      meterBar(920, 668, 300, match.p2, '#6fd2ff');
      // Round / fight banners (not over the title screen).
      if (screen !== 'title') {
        if (match.phase === 'intro') {
        banner('ROUND ' + match.round, 'rgba(255, 233, 196, 0.95)', 64);
        if (match.phaseT > 0.45) banner('FIGHT!', '#ffd23e', 120, 0.55 + (match.phaseT - 0.45) * 2);
      } else if (match.phase === 'roundEnd' && match.roundWinner) {
        banner('K.O.!', '#ff5a4a', 110, 0.5);
        ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillStyle = 'rgba(255, 233, 196, 0.95)';
        ctx.textAlign = 'center';
        ctx.fillText(match.roundWinner.def.name + ' takes the round', 640, 400);
      } else if (match.phase === 'roundEnd') {
        banner('DRAW', 'rgba(255, 233, 196, 0.95)', 90, 0.5);
      } else if (match.phase === 'matchEnd' && match.matchWinner) {
        banner(match.matchWinner.def.name + ' WINS!', match.matchWinner.def.accent, 84, 0.42);
        ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillStyle = 'rgba(255, 233, 196, 0.95)';
        ctx.textAlign = 'center';
        ctx.fillText('Press ENTER for a rematch  ·  M to mute', 640, 470);
      }
      if (screen === 'paused') {
        ctx.fillStyle = 'rgba(10, 8, 20, 0.65)';
        ctx.fillRect(0, 0, W, H);
        banner('PAUSED', 'rgba(255, 233, 196, 0.95)', 72, 0.5);
        ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
        ctx.fillStyle = 'rgba(255, 233, 196, 0.8)';
        ctx.textAlign = 'center';
        ctx.fillText('P or ESC to resume', 640, 430);
      }
      }
    }

    function meterBar(x, y, w, fighter, color) {
      var frac = fighter.meter / Ember.MAX_METER;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      rr(ctx, x - 3, y - 3, w + 6, 16, 5);
      ctx.fill();
      ctx.fillStyle = '#22202e';
      ctx.fillRect(x, y, w, 10);
      if (frac > 0) {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, w * frac, 10);
        ctx.globalAlpha = 1;
      }
      if (frac >= 1 - 0.001 || fighter.meter >= Ember.SPECIAL_COST) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = x < 640 ? 'left' : 'right';
        ctx.fillText(fighter.def.specialName.toUpperCase() + ' READY', x < 640 ? x : x + w, y - 8);
      }
    }

    function banner(text, color, size, yFrac) {
      var y = H * (yFrac || 0.32);
      ctx.save();
      ctx.font = 'bold ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(20, 10, 20, 0.85)';
      ctx.strokeText(text, 640, y);
      ctx.fillStyle = color;
      ctx.fillText(text, 640, y);
      ctx.restore();
    }

    function drawTitle(match) {
      ctx.fillStyle = 'rgba(12, 8, 24, 0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = 'rgba(20, 10, 20, 0.9)';
      ctx.strokeText('EMBER CLASH', 640, 170);
      ctx.fillText('EMBER CLASH', 640, 170);
      ctx.fillStyle = '#ffe9c4';
      ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('A two-player duel under the lanterns — fox spark vs crane frost', 640, 222);
      ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255, 233, 196, 0.9)';
      var lines = Ember.CONTROLS_TEXT;
      for (var i = 0; i < lines.length; i += 1) ctx.fillText(lines[i], 640, 470 + i * 30);
      var blink = 0.55 + 0.45 * Math.sin(match.totalTime * 4);
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PRESS ENTER TO FIGHT', 640, 600);
      ctx.globalAlpha = 1;
      ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255, 233, 196, 0.65)';
      ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match', 640, 640);
    }

    function draw(match, screen) {
      var dpr = window.devicePixelRatio || 1;
      var scale = canvas.width / W / dpr;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (match.shake > 0.3) {
        ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
      }
      drawStage(match.totalTime);
      drawPetals(match);
      drawFighter(match.p2, match.totalTime);
      drawFighter(match.p1, match.totalTime);
      for (var i = 0; i < match.projectiles.length; i += 1) drawProjectile(match.projectiles[i], match.totalTime);
      drawParticles(match);
      ctx.restore();
      drawHUD(match, screen);
      if (screen === 'title') drawTitle(match);
    }

    return { draw: draw, resize: resize };
  }

  Ember.createRenderer = createRenderer;
})();
