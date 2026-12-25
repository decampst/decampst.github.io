/* ============================================================================
 * BIOPHYSICS ARCADE HUB — Live Animated Preview Cards & Local Stats
 * ============================================================================ */
(function () {
  'use strict';

  // Hydrate saved local stats on launcher cards
  try {
    var hchHi = parseInt(localStorage.getItem('halfChargeHero_highScore_v1') || '0', 10);
    var hchBadge = document.getElementById('hch-stat-badge');
    if (hchBadge && hchHi > 0) {
      hchBadge.textContent = 'BEST: ' + hchHi.toLocaleString();
    }

    var lamHi = parseInt(localStorage.getItem('laminarDrift_highScore_v1') || '0', 10);
    var lamTime = parseFloat(localStorage.getItem('laminarDrift_bestTime_v1') || '0');
    var lamBadge = document.getElementById('laminar-stat-badge');
    if (lamBadge && lamHi > 0) {
      var mins = Math.floor(lamTime / 60);
      var secs = Math.floor(lamTime % 60);
      var tStr = mins + ':' + String(secs).padStart(2, '0');
      lamBadge.textContent = 'BEST: ' + lamHi.toLocaleString() + ' (' + tStr + ')';
    }
  } catch (e) { /* storage unavailable */ }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --------------------------------------------------------------------------
  // Preview 1: Half Charge Hero (Retro 8-Bit Pixel Attract Loop)
  // --------------------------------------------------------------------------
  var hchCanvas = document.getElementById('preview-hch');
  var hchCtx = hchCanvas ? hchCanvas.getContext('2d') : null;
  if (hchCtx) hchCtx.imageSmoothingEnabled = false;

  var hchPellets = [
    { x: 74, y: 54 }, { x: 120, y: 88 }, { x: 170, y: 58 },
    { x: 222, y: 92 }, { x: 145, y: 144 }, { x: 256, y: 142 },
    { x: 64, y: 138 }
  ];

  function drawHchPreview(t) {
    if (!hchCtx) return;
    var W = 320, H = 200;
    hchCtx.fillStyle = '#060a14';
    hchCtx.fillRect(0, 0, W, H);

    // Subtle active nematic director field
    hchCtx.strokeStyle = 'rgba(38, 86, 138, 0.42)';
    hchCtx.lineWidth = 1;
    for (var gy = 14; gy < H; gy += 16) {
      for (var gx = 14; gx < W; gx += 18) {
        var ang = Math.sin(gx * 0.02 + t * 0.9) * 0.65 + Math.cos(gy * 0.025 - t * 0.7) * 0.45;
        var dx = Math.cos(ang) * 5;
        var dy = Math.sin(ang) * 5;
        hchCtx.beginPath();
        hchCtx.moveTo(gx - dx, gy - dy);
        hchCtx.lineTo(gx + dx, gy + dy);
        hchCtx.stroke();
      }
    }

    // ATP pellets
    for (var i = 0; i < hchPellets.length; i++) {
      var p = hchPellets[i];
      var bob = Math.sin(t * 3 + i) * 1.2;
      hchCtx.fillStyle = '#ffd13b';
      hchCtx.fillRect(Math.round(p.x - 2), Math.round(p.y + bob - 2), 4, 4);
      hchCtx.fillStyle = '#fff9d6';
      hchCtx.fillRect(Math.round(p.x - 1), Math.round(p.y + bob - 1), 2, 2);
    }

    // Surge orb
    var sx = 248, sy = 56 + Math.sin(t * 4) * 2;
    hchCtx.fillStyle = 'rgba(57, 255, 156, 0.25)';
    hchCtx.fillRect(sx - 6, Math.round(sy - 6), 12, 12);
    hchCtx.fillStyle = '#39ff9c';
    hchCtx.fillRect(sx - 3, Math.round(sy - 3), 6, 6);

    // Player +1/2 comet gliding on a figure-8 orbit
    var cx = 152 + Math.cos(t * 0.95) * 76;
    var cy = 102 + Math.sin(t * 1.9) * 34;
    var vx = -Math.sin(t * 0.95) * 76 * 0.95;
    var vy = Math.cos(t * 1.9) * 34 * 1.9;
    var ca = Math.atan2(vy, vx);

    // Comet trail
    for (var tr = 1; tr <= 6; tr++) {
      var tt = t - tr * 0.06;
      var tx = 152 + Math.cos(tt * 0.95) * 76;
      var ty = 102 + Math.sin(tt * 1.9) * 34;
      hchCtx.fillStyle = 'rgba(56, 242, 255, ' + (0.45 - tr * 0.065) + ')';
      hchCtx.fillRect(Math.round(tx - 1), Math.round(ty - 1), 3, 3);
    }

    hchCtx.save();
    hchCtx.translate(Math.round(cx), Math.round(cy));
    hchCtx.rotate(ca);
    hchCtx.strokeStyle = '#0ea5e9';
    hchCtx.lineWidth = 2;
    hchCtx.beginPath();
    hchCtx.arc(-2, 0, 7, -Math.PI * 0.65, Math.PI * 0.65);
    hchCtx.stroke();
    hchCtx.fillStyle = '#38f2ff';
    hchCtx.fillRect(-3, -3, 7, 6);
    hchCtx.fillStyle = '#ffffff';
    hchCtx.fillRect(2, -1, 3, 2);
    hchCtx.restore();

    // -1/2 Trefoil defect
    var tx2 = 96 + Math.sin(t * 0.6) * 26;
    var ty2 = 136 + Math.cos(t * 0.8) * 18;
    hchCtx.save();
    hchCtx.translate(Math.round(tx2), Math.round(ty2));
    hchCtx.rotate(-t * 1.1);
    hchCtx.strokeStyle = '#ff47a3';
    hchCtx.lineWidth = 2;
    for (var arm = 0; arm < 3; arm++) {
      var aa = (arm * Math.PI * 2) / 3;
      hchCtx.beginPath();
      hchCtx.moveTo(0, 0);
      hchCtx.lineTo(Math.cos(aa) * 8, Math.sin(aa) * 8);
      hchCtx.stroke();
    }
    hchCtx.fillStyle = '#ff47a3';
    hchCtx.fillRect(-2, -2, 5, 5);
    hchCtx.fillStyle = '#ffd1e8';
    hchCtx.fillRect(-1, -1, 2, 2);
    hchCtx.restore();

    // Mini HUD strip
    hchCtx.fillStyle = 'rgba(9, 14, 26, 0.88)';
    hchCtx.fillRect(0, 0, W, 16);
    hchCtx.fillStyle = '#1e304c';
    hchCtx.fillRect(0, 15, W, 1);
    hchCtx.fillStyle = '#38f2ff';
    hchCtx.fillRect(8, 5, 28, 5);
    hchCtx.fillStyle = '#ffd13b';
    hchCtx.fillRect(114, 5, 62, 5);
    hchCtx.fillStyle = '#39ff9c';
    hchCtx.fillRect(262, 5, 48, 5);
  }

  // --------------------------------------------------------------------------
  // Preview 2: Laminar Drift (Light Glassmorphic Microfluidic Loop)
  // --------------------------------------------------------------------------
  var lamCanvas = document.getElementById('preview-laminar');
  var lamCtx = lamCanvas ? lamCanvas.getContext('2d') : null;

  var previewCells = [
    { offset: 0.0, target: true, shape: 'oval', color: '#059669', inner: 'dots' },
    { offset: 0.25, target: false, shape: 'round', color: '#db2777', inner: 'core' },
    { offset: 0.50, target: true, shape: 'oval', color: '#059669', inner: 'dots' },
    { offset: 0.75, target: false, shape: 'star', color: '#d97706', inner: 'ring' }
  ];

  function drawMiniCell(ctx, x, y, r, shape, color, inner, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Translucent glass cytoplasm fill
    ctx.fillStyle = color + '28';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    ctx.beginPath();
    if (shape === 'round') {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (shape === 'oval') {
      ctx.ellipse(0, 0, r * 1.32, r * 0.82, 0, 0, Math.PI * 2);
    } else if (shape === 'star') {
      for (var i = 0; i < 12; i++) {
        var a = (i * Math.PI) / 6;
        var rad = i % 2 === 0 ? r * 1.18 : r * 0.68;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Interior structure
    ctx.fillStyle = color;
    if (inner === 'core') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (inner === 'dots') {
      var pts = [[-4, -2], [3, -3], [0, 3], [5, 1], [-3, 2]];
      for (var d = 0; d < pts.length; d++) {
        ctx.beginPath();
        ctx.arc(pts[d][0] * (r / 11), pts[d][1] * (r / 11), 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (inner === 'ring') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawLaminarPreview(t) {
    if (!lamCtx) return;
    var W = 480, H = 300;
    var bg = lamCtx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f8fbff');
    bg.addColorStop(1, '#e6f1fa');
    lamCtx.fillStyle = bg;
    lamCtx.fillRect(0, 0, W, H);

    // Subtle PDMS micro-grid
    lamCtx.strokeStyle = 'rgba(14, 116, 144, 0.06)';
    lamCtx.lineWidth = 1;
    for (var gx = 24; gx < W; gx += 24) {
      lamCtx.beginPath();
      lamCtx.moveTo(gx, 0);
      lamCtx.lineTo(gx, H);
      lamCtx.stroke();
    }
    for (var gy = 24; gy < H; gy += 24) {
      lamCtx.beginPath();
      lamCtx.moveTo(0, gy);
      lamCtx.lineTo(W, gy);
      lamCtx.stroke();
    }

    // Channel Geometry: main horizontal + 2-way fork
    var chTop = 136, chBot = 196, forkX = 292;
    lamCtx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    lamCtx.beginPath();
    lamCtx.moveTo(0, chTop);
    lamCtx.lineTo(forkX, chTop);
    lamCtx.quadraticCurveTo(340, chTop, W, 112);
    lamCtx.lineTo(W, 160);
    lamCtx.quadraticCurveTo(355, 166, 330, 174);
    lamCtx.quadraticCurveTo(356, 194, W, 224);
    lamCtx.lineTo(W, 274);
    lamCtx.quadraticCurveTo(334, 232, forkX, chBot);
    lamCtx.lineTo(0, chBot);
    lamCtx.closePath();
    lamCtx.fill();

    // Determine if a target cell is in the sort zone right now for live pulse
    var pulseStrength = 0;
    for (var pc = 0; pc < previewCells.length; pc++) {
      var uCheck = (t * 0.28 + previewCells[pc].offset) % 1;
      var xCheck = -20 + uCheck * 530;
      if (previewCells[pc].target && xCheck > 246 && xCheck < 296) {
        pulseStrength = Math.max(pulseStrength, Math.sin(((xCheck - 246) / 50) * Math.PI));
      }
    }

    // Animated laminar streamlines
    lamCtx.lineWidth = 1.25;
    for (var s = -2; s <= 2; s++) {
      var sy = 166 + s * 10;
      lamCtx.strokeStyle = 'rgba(2, 132, 199, 0.22)';
      lamCtx.beginPath();
      lamCtx.moveTo(0, sy);
      for (var sx = 10; sx <= W; sx += 18) {
        var yPos = sy;
        if (sx > 240 && sx < 325) {
          var jetInfluence = Math.exp(-Math.pow((sx - 275) / 26, 2)) * pulseStrength * 22;
          yPos += jetInfluence;
        }
        if (sx > forkX) {
          var f = Math.min(1, (sx - forkX) / (W - forkX));
          if (s <= 0) yPos = sy + (136 + s * 8 - sy) * f + pulseStrength * 14 * Math.sin(f * Math.PI);
          else yPos = sy + (248 + (s - 1) * 9 - sy) * f;
        }
        lamCtx.lineTo(sx, yPos);
      }
      lamCtx.stroke();
    }

    // Hydrodynamic sort jet from top nozzle
    if (pulseStrength > 0.05) {
      var jetGrad = lamCtx.createLinearGradient(274, chTop, 274, chBot + 10);
      jetGrad.addColorStop(0, 'rgba(2, 132, 199, ' + (0.65 * pulseStrength) + ')');
      jetGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      lamCtx.fillStyle = jetGrad;
      lamCtx.beginPath();
      lamCtx.moveTo(264, chTop);
      lamCtx.lineTo(284, chTop);
      lamCtx.lineTo(298, chBot);
      lamCtx.lineTo(256, chBot);
      lamCtx.closePath();
      lamCtx.fill();
    }

    // Glass channel walls
    lamCtx.strokeStyle = 'rgba(14, 116, 144, 0.42)';
    lamCtx.lineWidth = 2.2;
    lamCtx.beginPath();
    lamCtx.moveTo(0, chTop);
    lamCtx.lineTo(262, chTop);
    lamCtx.moveTo(286, chTop);
    lamCtx.lineTo(forkX, chTop);
    lamCtx.quadraticCurveTo(340, chTop, W, 112);
    lamCtx.moveTo(0, chBot);
    lamCtx.lineTo(forkX, chBot);
    lamCtx.quadraticCurveTo(334, 232, W, 274);
    // Splitter wedge
    lamCtx.moveTo(W, 160);
    lamCtx.quadraticCurveTo(355, 166, 330, 174);
    lamCtx.quadraticCurveTo(356, 194, W, 224);
    lamCtx.stroke();

    // Sort nozzle stub
    lamCtx.strokeStyle = pulseStrength > 0.1 ? '#0284c7' : 'rgba(14, 116, 144, 0.55)';
    lamCtx.beginPath();
    lamCtx.moveTo(262, chTop - 18);
    lamCtx.lineTo(262, chTop);
    lamCtx.moveTo(286, chTop - 18);
    lamCtx.lineTo(286, chTop);
    lamCtx.stroke();

    // Flowing cells
    for (var c = 0; c < previewCells.length; c++) {
      var cell = previewCells[c];
      var u = (t * 0.28 + cell.offset) % 1;
      var cx = -20 + u * 530;
      var cy = 166 + Math.sin(u * 8 + c) * 4;
      if (cx > 268) {
        var frac = Math.min(1, (cx - 268) / (W - 268));
        if (cell.target) {
          cy = 166 + (248 - 166) * Math.pow(frac, 0.9);
        } else {
          cy = 166 + (136 - 166) * Math.pow(frac, 0.95);
        }
      }
      drawMiniCell(lamCtx, cx, cy, 11, cell.shape, cell.color, cell.inner, t * 0.6 + c);
    }

    // Upper-Right Frosted "IMAGE PHENOTYPE" Card
    lamCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    lamCtx.strokeStyle = 'rgba(2, 132, 199, 0.35)';
    lamCtx.lineWidth = 1.5;
    lamCtx.beginPath();
    lamCtx.roundRect(348, 16, 116, 80, 10);
    lamCtx.fill();
    lamCtx.stroke();

    lamCtx.fillStyle = '#0369a1';
    lamCtx.font = '700 8px "JetBrains Mono", monospace';
    lamCtx.fillText('IMAGE PHENOTYPE', 363, 30);
    drawMiniCell(lamCtx, 406, 58, 17, 'oval', '#059669', 'dots', Math.sin(t) * 0.2);
    lamCtx.fillStyle = '#475569';
    lamCtx.font = '600 8px "JetBrains Mono", monospace';
    lamCtx.fillText('OVAL · GFP · DOTS', 362, 88);

    // Branch Labels
    lamCtx.fillStyle = '#64748b';
    lamCtx.font = '700 10px "JetBrains Mono", monospace';
    lamCtx.fillText('WASTE', 432, 140);
    lamCtx.fillStyle = '#059669';
    lamCtx.fillText('SORT', 436, 252);
  }

  // Render initial frames immediately
  drawHchPreview(0.6);
  drawLaminarPreview(0.6);

  if (!reducedMotion) {
    var start = performance.now();
    function tick(now) {
      var t = (now - start) / 1000;
      drawHchPreview(t);
      drawLaminarPreview(t);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
