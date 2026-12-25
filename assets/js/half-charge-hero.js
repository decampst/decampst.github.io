/* ============================================================================
 * HALF CHARGE HERO — 8-Bit Active Nematics & Bioenergetics Arcade Game
 * Playable on GitHub Pages (100% client-side HTML5 Canvas + Web Audio API)
 * ============================================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  // Native low-res retro framebuffer (16:10)
  var W = 320;
  var H = 200;
  var HUD_H = 22;
  var PLAY_Y = HUD_H;
  var PLAY_H = H - HUD_H;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  var STORAGE_KEY = 'halfChargeHero_highScore_v1';

  // --------------------------------------------------------------------------
  // Crisp 5x7 Pixel Bitmap Font
  // --------------------------------------------------------------------------
  var FONT = {
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    'C': ['01110','10001','10000','10000','10000','10001','01110'],
    'D': ['11100','10010','10001','10001','10001','10010','11100'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'F': ['11111','10000','10000','11110','10000','10000','10000'],
    'G': ['01110','10001','10000','10111','10001','10001','01110'],
    'H': ['10001','10001','10001','11111','10001','10001','10001'],
    'I': ['01110','00100','00100','00100','00100','00100','01110'],
    'J': ['00111','00010','00010','00010','10010','10010','01100'],
    'K': ['10001','10010','10100','11000','10100','10010','10001'],
    'L': ['10000','10000','10000','10000','10000','10000','11111'],
    'M': ['10001','11011','10101','10101','10001','10001','10001'],
    'N': ['10001','11001','10101','10011','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'P': ['11110','10001','10001','11110','10000','10000','10000'],
    'Q': ['01110','10001','10001','10001','10101','10010','01101'],
    'R': ['11110','10001','10001','11110','10100','10010','10001'],
    'S': ['01111','10000','10000','01110','00001','00001','11110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    'U': ['10001','10001','10001','10001','10001','10001','01110'],
    'V': ['10001','10001','10001','10001','10001','01010','00100'],
    'W': ['10001','10001','10001','10101','10101','11011','10001'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
    'Y': ['10001','10001','01010','00100','00100','00100','00100'],
    'Z': ['11111','00001','00010','00100','01000','10000','11111'],
    '0': ['01110','10011','10101','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00110','01000','10000','11111'],
    '3': ['11110','00001','00001','01110','00001','00001','11110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','11110','00001','00001','10001','01110'],
    '6': ['01110','10000','11110','10001','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '/': ['00001','00010','00010','00100','01000','01000','10000'],
    ':': ['00000','00100','00100','00000','00100','00100','00000'],
    '.': ['00000','00000','00000','00000','00000','00100','00100'],
    ',': ['00000','00000','00000','00000','00000','00100','01000'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    '?': ['01110','10001','00001','00110','00100','00000','00100'],
    '=': ['00000','00000','11111','00000','11111','00000','00000'],
    '%': ['11001','11010','00100','00100','01011','10011','00000'],
    '[': ['01110','01000','01000','01000','01000','01000','01110'],
    ']': ['01110','00010','00010','00010','00010','00010','01110'],
    '(': ['00010','00100','01000','01000','01000','00100','00010'],
    ')': ['01000','00100','00010','00010','00010','00100','01000'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000']
  };

  function drawText(str, x, y, color, scale, align) {
    scale = scale || 1;
    var text = String(str).toUpperCase();
    var charW = 6 * scale;
    var totalW = text.length * charW - scale;
    var startX = Math.round(x);
    if (align === 'center') startX = Math.round(x - totalW / 2);
    else if (align === 'right') startX = Math.round(x - totalW);
    var startY = Math.round(y);
    ctx.fillStyle = color;
    for (var i = 0; i < text.length; i++) {
      var glyph = FONT[text[i]] || FONT[' '];
      var gx = startX + i * charW;
      for (var r = 0; r < 7; r++) {
        var row = glyph[r];
        for (var c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillRect(gx + c * scale, startY + r * scale, scale, scale);
          }
        }
      }
    }
  }

  function drawTextShadow(str, x, y, color, scale, align, shadowColor) {
    drawText(str, x + (scale || 1), y + (scale || 1), shadowColor || '#04060c', scale, align);
    drawText(str, x, y, color, scale, align);
  }

  // --------------------------------------------------------------------------
  // 8-Bit Web Audio Chiptune Synthesizer (Zero external assets)
  // --------------------------------------------------------------------------
  var audioCtx = null;
  var isMuted = false;

  function ensureAudio() {
    if (isMuted) return null;
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    var ac = ensureAudio();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function noiseBurst(dur, vol, delay) {
    var ac = ensureAudio();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var bufLen = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, bufLen, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    var src = ac.createBufferSource();
    var gain = ac.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  var SFX = {
    chomp: function (streak) {
      var pitch = 380 + Math.min(streak, 12) * 32;
      tone(pitch, 0.055, 'square', 0.06, 0, pitch * 1.38);
    },
    thrustTick: function () {
      tone(82 + Math.random() * 24, 0.04, 'triangle', 0.032, 0, 58);
    },
    overdrive: function () {
      var notes = [330, 440, 554, 659, 880];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], 0.075, 'square', 0.07, i * 0.045);
      }
    },
    smash: function () {
      noiseBurst(0.11, 0.09, 0);
      tone(220, 0.12, 'sawtooth', 0.07, 0, 70);
    },
    banish: function (combo) {
      var base = 440 + Math.min(combo, 5) * 110;
      tone(base, 0.07, 'square', 0.08, 0, base * 1.5);
      tone(base * 1.5, 0.11, 'square', 0.08, 0.06, base * 2.0);
    },
    annihilate: function () {
      noiseBurst(0.28, 0.12, 0);
      tone(420, 0.16, 'sawtooth', 0.09, 0, 110);
      tone(210, 0.24, 'square', 0.08, 0.12, 55);
    },
    jammed: function () {
      tone(300, 0.12, 'triangle', 0.09, 0, 180);
      tone(180, 0.18, 'triangle', 0.09, 0.11, 80);
      tone(90, 0.24, 'square', 0.07, 0.26, 48);
    },
    waveClear: function () {
      var seq = [392, 523, 659, 784, 659, 1046];
      var durs = [0.08, 0.08, 0.08, 0.1, 0.08, 0.22];
      var t = 0;
      for (var i = 0; i < seq.length; i++) {
        tone(seq[i], durs[i], 'square', 0.075, t);
        t += durs[i] * 0.95;
      }
    },
    bonus: function () {
      tone(587, 0.07, 'square', 0.07, 0);
      tone(880, 0.07, 'square', 0.07, 0.06);
      tone(1174, 0.14, 'square', 0.075, 0.12);
    },
    clark: function () {
      // Adorable 8-bit guinea pig wheek-wheek fanfare!
      tone(880, 0.09, 'triangle', 0.09, 0, 1560);
      tone(988, 0.11, 'triangle', 0.09, 0.11, 1760);
      tone(784, 0.08, 'square', 0.07, 0.25);
      tone(1046, 0.18, 'square', 0.08, 0.33);
    },
    konami: function () {
      var seq = [523, 659, 784, 1046, 1318, 1568];
      for (var i = 0; i < seq.length; i++) {
        tone(seq[i], 0.08, 'square', 0.075, i * 0.06);
      }
    },
    lowAtp: function () {
      tone(220, 0.06, 'square', 0.045, 0);
    },
    // Easter Egg: 8-bit Piezo Stage Fight Song ("Victory for MSU" — Go Green!)
    fightSong: function () {
      // Cheerful brass-style chiptune opening riff in Bb major
      var notes = [
        [466.16, 0.16], [587.33, 0.16], [698.46, 0.16], [932.33, 0.28],
        [783.99, 0.14], [932.33, 0.14], [783.99, 0.14], [698.46, 0.28],
        [587.33, 0.16], [698.46, 0.16], [783.99, 0.16], [698.46, 0.16],
        [587.33, 0.16], [523.25, 0.16], [466.16, 0.34]
      ];
      var t = 0.05;
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i][0], notes[i][1] * 0.9, 'square', 0.065, t);
        tone(notes[i][0] * 0.5, notes[i][1] * 0.85, 'triangle', 0.04, t);
        t += notes[i][1];
      }
    }
  };

  // --------------------------------------------------------------------------
  // Science Tips & Lab Notebook Profiles
  // --------------------------------------------------------------------------
  var SCIENCE_TIPS = [
    '+1/2 DEFECTS SELF-PROPEL DUE TO ASYMMETRIC ACTIVE STRESSES.',
    'OPPOSITE CHARGES (+1/2 AND -1/2) ATTRACT AND ANNIHILATE!',
    'KINESIN MOTORS HYDROLYZE ATP TO SLIDE MICROTUBULES APART.',
    'PEP + PYRUVATE KINASE REGENERATE ATP TO FUEL ACTIVE NEMATICS.',
    'PEG DEPLETION CONCENTRATES MICROTUBULES AT THE INTERFACE.',
    'UNJAMMING TRANSITIONS TURN SOLID-LIKE LAYERS INTO FLOWING FLUIDS.',
    '+1/2 DEFECTS CAN FORM LONG-RANGE ORIENTATIONAL ORDER (S).',
    'SCREEN WRAP = PERIODIC BOUNDARY CONDITIONS IN PHYSICS!'
  ];

  // --------------------------------------------------------------------------
  // Input Handling + Konami Code Detector
  // --------------------------------------------------------------------------
  var keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false
  };

  var KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  var konamiIdx = 0;
  var polScopeMode = false;

  function handleKeyCode(code, isDown) {
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = isDown;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = isDown;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = isDown;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = isDown;
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keys.boost = isDown;
  }

  function isGameKey(e) {
    var kc = e.keyCode || e.which || 0;
    return (
      kc === 32 || (kc >= 37 && kc <= 40) ||
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1 ||
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space', 'Spacebar'].indexOf(e.key) !== -1
    );
  }

  function isSpaceKey(e) {
    var kc = e.keyCode || e.which || 0;
    return kc === 32 || e.code === 'Space' || e.key === ' ' || e.key === 'Space' || e.key === 'Spacebar';
  }

  window.addEventListener('keydown', function (e) {
    // Prevent page scrolling or focused-button clicks with arcade keys
    if (isGameKey(e)) {
      e.preventDefault();
    }

    // Konami code tracker (works anywhere on the arcade page)
    var expected = KONAMI[konamiIdx];
    var matched = (e.key === expected) || (e.key && e.key.toLowerCase() === expected);
    if (matched) {
      konamiIdx++;
      if (konamiIdx >= KONAMI.length) {
        konamiIdx = 0;
        polScopeMode = !polScopeMode;
        SFX.konami();
        spawnToast(polScopeMode ? 'POLSCOPE RAINBOW MODE ON!' : 'FLUORESCENCE MODE RESTORED', '#39ff9c', 2.4);
      }
    } else if (e.key !== 'Shift') {
      konamiIdx = (e.key === KONAMI[0]) ? 1 : 0;
    }

    if (e.code === 'KeyN') {
      toggleMute();
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.mode === 'PLAYING') {
        state.mode = 'PAUSED';
        updateToolbarButtons();
      } else if (state.mode === 'PAUSED') {
        state.mode = 'PLAYING';
        updateToolbarButtons();
      }
      return;
    }

    if (state.mode === 'TITLE') {
      if (e.code === 'KeyM') {
        SFX.fightSong();
        spawnToast('PIEZO STAGE: GO GREEN!', '#39ff9c', 2.6);
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        startNewGame();
        return;
      }
    }

    if (state.mode === 'GAMEOVER') {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') {
        startNewGame();
        return;
      }
    }

    handleKeyCode(e.code, true);
    if (isSpaceKey(e)) keys.boost = true;
  }, { capture: true, passive: false });

  window.addEventListener('keypress', function (e) {
    if (isGameKey(e)) {
      e.preventDefault();
    }
  }, { capture: true, passive: false });

  window.addEventListener('keyup', function (e) {
    if (isGameKey(e)) {
      e.preventDefault();
    }
    handleKeyCode(e.code, false);
    if (isSpaceKey(e)) keys.boost = false;
  }, { capture: true, passive: false });

  canvas.addEventListener('click', function () {
    ensureAudio();
    if (canvas.focus) canvas.focus({ preventScroll: true });
    if (state.mode === 'TITLE' || state.mode === 'GAMEOVER') {
      startNewGame();
    } else if (state.mode === 'PAUSED') {
      state.mode = 'PLAYING';
      updateToolbarButtons();
    }
  });

  // --------------------------------------------------------------------------
  // Game State
  // --------------------------------------------------------------------------
  var highScore = 0;
  try {
    highScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10) || 0;
  } catch (err) {
    highScore = 0;
  }

  function saveHighScore(val) {
    highScore = val;
    try {
      localStorage.setItem(STORAGE_KEY, String(val));
    } catch (err) { /* ignore private mode */ }
  }

  var state = {
    mode: 'TITLE', // TITLE | PLAYING | PAUSED | WAVECLEAR | GAMEOVER
    time: 0,
    score: 0,
    wave: 1,
    lives: 3,
    newRecord: false,
    pbcShown: false,
    shake: 0,
    flash: 0,
    flashColor: '#ffffff',
    waveTimer: 0,
    tipIndex: Math.floor(Math.random() * SCIENCE_TIPS.length),
    directorAngle: 0,
    pegTimer: 0,
    tmreTimer: 0,
    kinesinTimer: 0,
    bonusSpawnTimer: 9,
    // Metabolic telemetry for Lab Notebook Stamp
    glycoTime: 0,
    oxphosTime: 0,
    maxOrderS: 0,
    annihilations: 0,
    unjammedCount: 0,
    chompStreak: 0,
    chompTimer: 0,
    lowAtpBeepTimer: 0,
    thrustSoundTimer: 0,
    // Entities
    player: null,
    pellets: [],
    trefoils: [],
    rogues: [],
    jammed: [],
    bonusItem: null,
    particles: [],
    popups: [],
    toast: null
  };

  function createPlayer() {
    return {
      x: W / 2,
      y: PLAY_Y + PLAY_H / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      atp: 100,
      glycoCharge: 45,
      overdriveTimer: 0,
      banishCombo: 0,
      invulnTimer: 2.0,
      orderS: 0.4,
      alignedBonus: false,
      redoxDisplay: 0.85, // 1.0 = high NAD+/NADH (OxPhos), 0.1 = low (Glycolysis)
      trail: []
    };
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function wrapX(x) {
    if (x < 0) return x + W;
    if (x >= W) return x - W;
    return x;
  }

  function wrapY(y) {
    if (y < PLAY_Y) return y + PLAY_H;
    if (y >= H) return y - PLAY_H;
    return y;
  }

  function torusDelta(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    if (dx > W / 2) dx -= W;
    if (dx < -W / 2) dx += W;
    if (dy > PLAY_H / 2) dy -= PLAY_H;
    if (dy < -PLAY_H / 2) dy += PLAY_H;
    return { dx: dx, dy: dy, dist: Math.sqrt(dx * dx + dy * dy) };
  }

  function spawnParticles(x, y, color, count, speed, life) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (0.3 + Math.random() * 0.9) * (speed || 55);
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color: color,
        life: (0.5 + Math.random() * 0.5) * (life || 0.55),
        maxLife: life || 0.55,
        size: Math.random() < 0.35 ? 2 : 1
      });
    }
  }

  function spawnPopup(text, x, y, color) {
    state.popups.push({
      text: text,
      x: Math.max(18, Math.min(W - 18, x)),
      y: Math.max(PLAY_Y + 10, Math.min(H - 12, y)),
      color: color || '#ffffff',
      life: 1.05
    });
  }

  function spawnToast(text, color, dur) {
    state.toast = {
      text: text,
      color: color || '#38f2ff',
      life: dur || 2.0,
      maxLife: dur || 2.0
    };
  }

  function addScore(pts, popupX, popupY, color) {
    var mult = 1;
    if (state.kinesinTimer > 0) mult *= 2;
    if (state.player && state.player.alignedBonus) mult *= 1.5;
    var total = Math.round(pts * mult);
    state.score += total;
    if (state.score > highScore) {
      if (!state.newRecord && highScore > 0) {
        spawnToast('NEW HIGH SCORE!', '#ffd13b', 2.0);
      }
      state.newRecord = true;
      saveHighScore(state.score);
    }
    if (popupX !== undefined) {
      spawnPopup('+' + total, popupX, popupY, color || '#ffd13b');
    }
    return total;
  }

  // --------------------------------------------------------------------------
  // Wave Spawning
  // --------------------------------------------------------------------------
  function safeSpot(minDistFromPlayer) {
    var px = state.player ? state.player.x : W / 2;
    var py = state.player ? state.player.y : PLAY_Y + PLAY_H / 2;
    for (var tries = 0; tries < 40; tries++) {
      var x = 16 + Math.random() * (W - 32);
      var y = PLAY_Y + 14 + Math.random() * (PLAY_H - 28);
      if (torusDelta(px, py, x, y).dist >= minDistFromPlayer) {
        return { x: x, y: y };
      }
    }
    return { x: 24, y: PLAY_Y + 24 };
  }

  function setupWave(waveNum) {
    state.wave = waveNum;
    state.directorAngle = ((waveNum - 1) * 0.52) % Math.PI;
    state.pellets = [];
    state.trefoils = [];
    state.rogues = [];
    state.jammed = [];
    state.bonusItem = null;
    state.bonusSpawnTimer = 7 + Math.random() * 5;

    // 1. Spawn ATP pellets in graceful nematic wave lanes (Pac-Man dot feel!)
    var cols = 6;
    var rows = 4;
    var padX = 28;
    var padY = 20;
    var stepX = (W - padX * 2) / (cols - 1);
    var stepY = (PLAY_H - padY * 2) / (rows - 1);
    var superCount = waveNum >= 4 ? 3 : 2;
    var superSlots = [];
    while (superSlots.length < superCount) {
      var idx = Math.floor(Math.random() * (cols * rows));
      if (superSlots.indexOf(idx) === -1) superSlots.push(idx);
    }

    var pIdx = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var bx = padX + c * stepX + Math.sin(r * 1.4 + waveNum) * 9;
        var by = PLAY_Y + padY + r * stepY + Math.cos(c * 1.2 + waveNum) * 7;
        // Skip dead-center spawn tile on Wave 1 so player doesn't instantly eat it
        if (state.player && torusDelta(state.player.x, state.player.y, bx, by).dist < 18) {
          pIdx++;
          continue;
        }
        state.pellets.push({
          x: Math.max(12, Math.min(W - 12, bx)),
          y: Math.max(PLAY_Y + 10, Math.min(H - 10, by)),
          isSuper: superSlots.indexOf(pIdx) !== -1,
          phase: Math.random() * Math.PI * 2
        });
        pIdx++;
      }
    }

    // 2. Spawn -1/2 Trefoil defects (Asteroids hazards that gently attract +1/2!)
    var numTrefoils = Math.min(2 + Math.floor(waveNum * 0.75), 6);
    for (var t = 0; t < numTrefoils; t++) {
      var pos = safeSpot(72);
      var ang = Math.random() * Math.PI * 2;
      var spd = 16 + waveNum * 2.5 + Math.random() * 12;
      state.trefoils.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 1.1),
        radius: 6.5,
        respawnTimer: 0
      });
    }

    // 3. Spawn Jammed Cell Clusters (Wave 2+, epithelial asteroids!)
    var numJammed = waveNum === 1 ? 1 : Math.min(1 + waveNum, 5);
    for (var j = 0; j < numJammed; j++) {
      var jp = safeSpot(64);
      var ja = Math.random() * Math.PI * 2;
      var jspd = 8 + Math.random() * 10;
      state.jammed.push({
        x: jp.x,
        y: jp.y,
        vx: Math.cos(ja) * jspd,
        vy: Math.sin(ja) * jspd,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.8,
        radius: 9.5
      });
    }

    // 4. Spawn Rogue +1/2 Comets (Wave 2+, can be baited into -1/2 for self-annihilation!)
    var numRogues = waveNum < 2 ? 0 : Math.min(Math.floor(waveNum / 2), 3);
    for (var rg = 0; rg < numRogues; rg++) {
      var rp = safeSpot(78);
      var ra = Math.random() * Math.PI * 2;
      var rspd = 36 + waveNum * 3;
      state.rogues.push({
        x: rp.x,
        y: rp.y,
        vx: Math.cos(ra) * rspd,
        vy: Math.sin(ra) * rspd,
        angle: ra,
        radius: 5.5
      });
    }

    // Subtle pair-nucleation flash for waves > 1
    if (waveNum > 1) {
      spawnToast('BEND INSTABILITY! WAVE ' + waveNum, '#38f2ff', 2.0);
    }
  }

  function startNewGame() {
    ensureAudio();
    state.mode = 'PLAYING';
    state.score = 0;
    state.wave = 1;
    state.lives = 3;
    state.newRecord = false;
    state.pbcShown = false;
    state.shake = 0;
    state.flash = 0;
    state.pegTimer = 0;
    state.tmreTimer = 0;
    state.kinesinTimer = 0;
    state.glycoTime = 0;
    state.oxphosTime = 0;
    state.maxOrderS = 0;
    state.annihilations = 0;
    state.unjammedCount = 0;
    state.chompStreak = 0;
    state.chompTimer = 0;
    state.particles = [];
    state.popups = [];
    state.toast = null;
    state.player = createPlayer();
    setupWave(1);
    SFX.waveClear();
    updateToolbarButtons();
  }

  // Attract-mode background entities for Title Screen
  var attractEntities = [];
  function initAttract() {
    attractEntities = [];
    for (var i = 0; i < 4; i++) {
      var a = Math.random() * Math.PI * 2;
      attractEntities.push({
        kind: i % 2 === 0 ? '+1/2' : '-1/2',
        x: Math.random() * W,
        y: PLAY_Y + Math.random() * PLAY_H,
        vx: Math.cos(a) * (i % 2 === 0 ? 34 : 14),
        vy: Math.sin(a) * (i % 2 === 0 ? 34 : 14),
        rot: a
      });
    }
  }
  initAttract();

  // --------------------------------------------------------------------------
  // Bonus Pickup Spawner (TMRE, PEG, KINESIN, Ultra-Rare CLARK!)
  // --------------------------------------------------------------------------
  function spawnBonusPickup() {
    var pos = safeSpot(50);
    var roll = Math.random();
    var kind;
    if (state.wave === 5 && !state.clarkSpawnedWave5) {
      kind = 'CLARK';
      state.clarkSpawnedWave5 = true;
    } else if (roll < 0.09) {
      kind = 'CLARK';
    } else if (roll < 0.40) {
      kind = 'PEP';
    } else if (roll < 0.70) {
      kind = 'PEG';
    } else {
      kind = 'KIN4';
    }
    state.bonusItem = {
      kind: kind,
      x: pos.x,
      y: pos.y,
      life: 11.0,
      phase: 0
    };
    spawnParticles(pos.x, pos.y, '#ffffff', 10, 40, 0.4);
  }

  // --------------------------------------------------------------------------
  // Player Loss-of-Life Handler
  // --------------------------------------------------------------------------
  function loseLife(reason, color) {
    var p = state.player;
    state.lives--;
    state.shake = 0.35;
    state.flash = 0.25;
    state.flashColor = color || '#ff47a3';
    spawnParticles(p.x, p.y, '#38f2ff', 18, 85, 0.7);
    spawnParticles(p.x, p.y, color || '#ff47a3', 18, 70, 0.75);

    if (reason === 'JAMMED') {
      SFX.jammed();
      spawnToast('ATP DEPLETED — JAMMED!', '#ffd13b', 2.0);
    } else {
      SFX.annihilate();
      spawnToast('PAIR ANNIHILATION!', '#ff47a3', 2.0);
    }

    if (state.lives <= 0) {
      state.mode = 'GAMEOVER';
      state.tipIndex = Math.floor(Math.random() * SCIENCE_TIPS.length);
      if (state.newRecord && state.score > 0) {
        setTimeout(function () {
          if (state.mode === 'GAMEOVER') SFX.fightSong();
        }, 420);
      }
      updateToolbarButtons();
      return;
    }

    // Respawn safely at center with fresh ATP and invulnerability shield
    p.x = W / 2;
    p.y = PLAY_Y + PLAY_H / 2;
    p.vx = 0;
    p.vy = 0;
    p.atp = 100;
    p.overdriveTimer = 0;
    p.invulnTimer = 2.6;
    p.trail = [];
  }

  // --------------------------------------------------------------------------
  // Update Loop
  // --------------------------------------------------------------------------
  function update(dt) {
    state.time += dt;

    if (state.toast) {
      state.toast.life -= dt;
      if (state.toast.life <= 0) state.toast = null;
    }

    if (state.mode === 'TITLE') {
      state.directorAngle = Math.sin(state.time * 0.22) * 0.6;
      for (var ai = 0; ai < attractEntities.length; ai++) {
        var ae = attractEntities[ai];
        ae.x = wrapX(ae.x + ae.vx * dt);
        ae.y = wrapY(ae.y + ae.vy * dt);
        ae.rot = ae.kind === '+1/2' ? Math.atan2(ae.vy, ae.vx) : ae.rot + dt * 1.1;
      }
      return;
    }

    if (state.mode === 'PAUSED' || state.mode === 'GAMEOVER') {
      updateParticlesAndPopups(dt);
      return;
    }

    if (state.mode === 'WAVECLEAR') {
      state.waveTimer -= dt;
      updateParticlesAndPopups(dt);
      if (state.waveTimer <= 0) {
        state.mode = 'PLAYING';
        setupWave(state.wave + 1);
      }
      return;
    }

    // --- PLAYING ---
    var p = state.player;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.pegTimer > 0) state.pegTimer = Math.max(0, state.pegTimer - dt);
    if (state.tmreTimer > 0) state.tmreTimer = Math.max(0, state.tmreTimer - dt);
    if (state.kinesinTimer > 0) state.kinesinTimer = Math.max(0, state.kinesinTimer - dt);
    if (state.chompTimer > 0) {
      state.chompTimer -= dt;
      if (state.chompTimer <= 0) state.chompStreak = 0;
    }
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    // Subtle slow drift of nematic background orientation (snaps flat during PEG)
    if (state.pegTimer <= 0) {
      state.directorAngle += dt * 0.04;
    }

    // Manual Kinesin Overdrive activation
    if (keys.boost && p.overdriveTimer <= 0 && p.glycoCharge >= 35) {
      var boostDur = 2.6 + (p.glycoCharge / 100) * 3.8;
      p.overdriveTimer = boostDur;
      p.glycoCharge = 0;
      p.banishCombo = 0;
      SFX.overdrive();
      spawnToast('KINESIN OVERDRIVE!', '#ff9d2e', 1.4);
      spawnParticles(p.x, p.y, '#ff9d2e', 16, 75, 0.5);
    }

    var inOverdrive = p.overdriveTimer > 0;
    if (inOverdrive) {
      p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
      state.glycoTime += dt;
      p.redoxDisplay += (0.14 - p.redoxDisplay) * Math.min(1, dt * 5);
    } else {
      state.oxphosTime += dt;
      p.redoxDisplay += (0.88 - p.redoxDisplay) * Math.min(1, dt * 2.5);
    }

    // Asteroids-style Rotation & Thrust
    var turnSpeed = inOverdrive ? 4.4 : 3.85;
    if (keys.left) p.angle -= turnSpeed * dt;
    if (keys.right) p.angle += turnSpeed * dt;

    var thrustAccel = inOverdrive ? 205 : 138;
    var maxSpeed = inOverdrive ? 128 : (state.pegTimer > 0 ? 96 : 84);

    // Ambient nematic director (excluding player's own singularity) for Order S & PEG slipstream
    var localDir = getAmbientDirectorAngle(p.x, p.y);
    if (keys.up) {
      p.vx += Math.cos(p.angle) * thrustAccel * dt;
      p.vy += Math.sin(p.angle) * thrustAccel * dt;

      // PEG slipstream boost when moving along microtubule lanes
      if (state.pegTimer > 0) {
        var alignCos = Math.abs(Math.cos(p.angle - localDir));
        if (alignCos > 0.78) {
          p.vx += Math.cos(p.angle) * 45 * dt;
          p.vy += Math.sin(p.angle) * 45 * dt;
        }
      }

      state.thrustSoundTimer -= dt;
      if (state.thrustSoundTimer <= 0) {
        SFX.thrustTick();
        state.thrustSoundTimer = 0.085;
      }

      // Exhaust pixel sparks
      if (Math.random() < 0.75) {
        var tailX = p.x - Math.cos(p.angle) * 6;
        var tailY = p.y - Math.sin(p.angle) * 6;
        state.particles.push({
          x: tailX,
          y: tailY,
          vx: -Math.cos(p.angle) * (28 + Math.random() * 25) + (Math.random() - 0.5) * 18,
          vy: -Math.sin(p.angle) * (28 + Math.random() * 25) + (Math.random() - 0.5) * 18,
          color: inOverdrive ? '#ff9d2e' : (polScopeMode ? '#39ff9c' : '#38f2ff'),
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          size: 1
        });
      }
    }

    // Optional viscous brake
    if (keys.down) {
      var brake = Math.pow(0.22, dt);
      p.vx *= brake;
      p.vy *= brake;
    }

    // Gentle oil-water viscous drag so Asteroids drift feels silky & controllable
    var drag = Math.pow(inOverdrive ? 0.52 : 0.42, dt);
    p.vx *= drag;
    p.vy *= drag;

    var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (spd > maxSpeed) {
      p.vx = (p.vx / spd) * maxSpeed;
      p.vy = (p.vy / spd) * maxSpeed;
      spd = maxSpeed;
    }

    // Orientational Order Parameter S = 2*cos^2(theta) - 1 (mapped cleanly to 0..0.99)
    if (spd > 18) {
      var velAng = Math.atan2(p.vy, p.vx);
      var cosDiff = Math.cos(velAng - localDir);
      var instantS = Math.max(0, Math.min(0.99, cosDiff * cosDiff));
      p.orderS += (instantS - p.orderS) * Math.min(1, dt * 3.0);
    } else {
      p.orderS += (0.25 - p.orderS) * Math.min(1, dt * 1.5);
    }
    p.alignedBonus = p.orderS >= 0.80 && spd > 22;
    if (p.orderS > state.maxOrderS) state.maxOrderS = p.orderS;

    // Move Player & Check Periodic Boundary Wrap
    var prevX = p.x;
    var prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    var wrapped = (p.x < 0 || p.x >= W || p.y < PLAY_Y || p.y >= H);
    p.x = wrapX(p.x);
    p.y = wrapY(p.y);
    if (wrapped && !state.pbcShown) {
      state.pbcShown = true;
      spawnPopup('[PBC]', p.x, p.y - 8, '#7dd3fc');
    }

    // Comet trail
    if (spd > 14 && !wrapped && Math.abs(p.x - prevX) < 40 && Math.abs(p.y - prevY) < 40) {
      p.trail.push({ x: p.x, y: p.y, life: inOverdrive ? 0.28 : 0.16 });
      if (p.trail.length > 14) p.trail.shift();
    }
    for (var ti = p.trail.length - 1; ti >= 0; ti--) {
      p.trail[ti].life -= dt;
      if (p.trail[ti].life <= 0) p.trail.splice(ti, 1);
    }

    // ATP Bioenergetics Drain
    var drainRate = 2.6; // basal metabolism
    if (keys.up) drainRate += inOverdrive ? 4.2 : 2.9;
    if (state.tmreTimer > 0) drainRate *= 0.35; // TMRE mitochondrial efficiency!
    if (p.invulnTimer > 1.2) drainRate *= 0.25;
    p.atp = Math.max(0, p.atp - drainRate * dt);

    if (p.atp <= 22 && p.atp > 0) {
      state.lowAtpBeepTimer -= dt;
      if (state.lowAtpBeepTimer <= 0) {
        SFX.lowAtp();
        state.lowAtpBeepTimer = 0.65;
      }
    }
    if (p.atp <= 0) {
      loseLife('JAMMED', '#ffd13b');
      return;
    }

    // --- Pellets (ATP & 2-NBDG Super-Glucose) ---
    for (var pi = state.pellets.length - 1; pi >= 0; pi--) {
      var pel = state.pellets[pi];
      pel.phase += dt * 5;
      var pd = torusDelta(p.x, p.y, pel.x, pel.y);
      var grabR = pel.isSuper ? 10 : 8.5;
      if (pd.dist < grabR) {
        state.pellets.splice(pi, 1);
        if (pel.isSuper) {
          p.atp = Math.min(100, p.atp + 34);
          p.overdriveTimer = Math.max(p.overdriveTimer, 6.2);
          p.banishCombo = 0;
          addScore(100, pel.x, pel.y - 4, '#39ff9c');
          SFX.overdrive();
          spawnToast('ATP SURGE! KINESIN OVERDRIVE!', '#39ff9c', 1.6);
          spawnParticles(pel.x, pel.y, '#39ff9c', 16, 70, 0.55);
        } else {
          p.atp = Math.min(100, p.atp + 14);
          p.glycoCharge = Math.min(100, p.glycoCharge + 10);
          state.chompStreak++;
          state.chompTimer = 1.4;
          addScore(25, pel.x, pel.y - 4, '#ffd13b');
          SFX.chomp(state.chompStreak);
          spawnParticles(pel.x, pel.y, '#ffd13b', 5, 42, 0.3);
        }
      }
    }

    // Check Wave Clear!
    if (state.pellets.length === 0) {
      var waveBonus = 250 * state.wave;
      addScore(waveBonus, W / 2, PLAY_Y + PLAY_H / 2 - 14, '#38f2ff');
      state.mode = 'WAVECLEAR';
      state.waveTimer = 1.75;
      p.atp = Math.min(100, p.atp + 35);
      SFX.waveClear();
      spawnParticles(p.x, p.y, '#38f2ff', 22, 85, 0.8);
      return;
    }

    // --- Bonus Pickups ---
    if (!state.bonusItem) {
      state.bonusSpawnTimer -= dt;
      if (state.bonusSpawnTimer <= 0) {
        spawnBonusPickup();
      }
    } else {
      var bi = state.bonusItem;
      bi.life -= dt;
      bi.phase += dt * 6;
      if (torusDelta(p.x, p.y, bi.x, bi.y).dist < 11) {
        if (bi.kind === 'CLARK') {
          addScore(2500, bi.x, bi.y - 6, '#ffb6c1');
          p.atp = 100;
          SFX.clark();
          spawnToast('CLARK THE GUINEA PIG! +2500', '#ffb6c1', 2.4);
          spawnParticles(bi.x, bi.y, '#ffb6c1', 24, 80, 0.75);
        } else if (bi.kind === 'PEP') {
          state.tmreTimer = 10.0;
          p.atp = Math.min(100, p.atp + 25);
          addScore(300, bi.x, bi.y - 6, '#ff6b9d');
          SFX.bonus();
          spawnToast('PEP ATP-REGEN! LOW FUEL DRAIN', '#ff6b9d', 2.0);
          spawnParticles(bi.x, bi.y, '#ff6b9d', 16, 65, 0.55);
        } else if (bi.kind === 'PEG') {
          state.pegTimer = 10.0;
          addScore(300, bi.x, bi.y - 6, '#38f2ff');
          SFX.bonus();
          spawnToast('PEG DEPLETION! SLIPSTREAM LANES', '#38f2ff', 2.0);
          spawnParticles(bi.x, bi.y, '#38f2ff', 16, 65, 0.55);
        } else {
          state.kinesinTimer = 9.0;
          addScore(300, bi.x, bi.y - 6, '#a3ff3b');
          SFX.bonus();
          spawnToast('KINESIN TETRAMER! 2X SCORE', '#a3ff3b', 2.0);
          spawnParticles(bi.x, bi.y, '#a3ff3b', 16, 65, 0.55);
        }
        state.bonusItem = null;
        state.bonusSpawnTimer = 14 + Math.random() * 8;
      } else if (bi.life <= 0) {
        state.bonusItem = null;
        state.bonusSpawnTimer = 12 + Math.random() * 8;
      }
    }

    // --- -1/2 Trefoil Defects ---
    for (var tr = 0; tr < state.trefoils.length; tr++) {
      var tf = state.trefoils[tr];
      if (tf.respawnTimer > 0) {
        tf.respawnTimer -= dt;
        if (tf.respawnTimer <= 0) {
          var np = safeSpot(82);
          tf.x = np.x;
          tf.y = np.y;
          spawnParticles(tf.x, tf.y, '#ff47a3', 10, 40, 0.4);
        }
        continue;
      }

      tf.rot += tf.rotSpeed * dt;
      var td = torusDelta(p.x, p.y, tf.x, tf.y);

      // Opposite topological charge attraction (+1/2 <-> -1/2) when nearby!
      if (td.dist < 62 && td.dist > 4) {
        var pullDir = inOverdrive ? -1 : 1; // Flees gently when player is in Overdrive!
        var pullMag = (1 - td.dist / 62) * (inOverdrive ? 36 : 26);
        tf.vx -= (td.dx / td.dist) * pullMag * pullDir * dt;
        tf.vy -= (td.dy / td.dist) * pullMag * pullDir * dt;
        if (!inOverdrive && p.invulnTimer <= 0) {
          // Gentle opposite-charge pull on the player too!
          p.vx += (td.dx / td.dist) * pullMag * 0.45 * dt;
          p.vy += (td.dy / td.dist) * pullMag * 0.45 * dt;
        }
      }

      // Cap trefoil speed
      var tspd = Math.sqrt(tf.vx * tf.vx + tf.vy * tf.vy);
      var maxTf = 28 + state.wave * 3.5;
      if (tspd > maxTf) {
        tf.vx = (tf.vx / tspd) * maxTf;
        tf.vy = (tf.vy / tspd) * maxTf;
      }

      tf.x = wrapX(tf.x + tf.vx * dt);
      tf.y = wrapY(tf.y + tf.vy * dt);

      // Collision with Player
      if (td.dist < tf.radius + 5) {
        if (inOverdrive) {
          // Pac-Man ghost chomp combo: 200 -> 400 -> 800 -> 1600!
          p.banishCombo++;
          var comboPts = 200 * Math.pow(2, Math.min(p.banishCombo - 1, 3));
          addScore(comboPts, tf.x, tf.y - 6, '#38f2ff');
          state.annihilations++;
          SFX.banish(p.banishCombo);
          state.shake = 0.14;
          spawnParticles(tf.x, tf.y, '#ff47a3', 14, 70, 0.5);
          spawnParticles(tf.x, tf.y, '#38f2ff', 10, 60, 0.45);
          tf.respawnTimer = 4.2;
        } else if (p.invulnTimer <= 0) {
          loseLife('ANNIHILATED', '#ff47a3');
          return;
        }
      }
    }

    // --- Rogue +1/2 Comets (Repel player, annihilate on contact with -1/2!) ---
    for (var ri = state.rogues.length - 1; ri >= 0; ri--) {
      var rg = state.rogues[ri];
      rg.x = wrapX(rg.x + rg.vx * dt);
      rg.y = wrapY(rg.y + rg.vy * dt);
      rg.angle = Math.atan2(rg.vy, rg.vx);

      // Same-charge repulsion with player
      var rpd = torusDelta(p.x, p.y, rg.x, rg.y);
      if (rpd.dist < 26 && rpd.dist > 1) {
        var rep = (1 - rpd.dist / 26) * 95;
        rg.vx += (rpd.dx / rpd.dist) * rep * dt;
        rg.vy += (rpd.dy / rpd.dist) * rep * dt;
        if (rpd.dist < 11) {
          // Elastic bounce + nudge rogue away so you can herd it into a -1/2!
          var nx = rpd.dx / rpd.dist;
          var ny = rpd.dy / rpd.dist;
          rg.vx = nx * (inOverdrive ? 95 : 58);
          rg.vy = ny * (inOverdrive ? 95 : 58);
          if (!inOverdrive) {
            p.vx -= nx * 24;
            p.vy -= ny * 24;
          }
          SFX.smash();
        }
      }

      // Check Rogue +1/2 colliding with a -1/2 Trefoil -> TOPOLOGY BONUS!
      for (var t2 = 0; t2 < state.trefoils.length; t2++) {
        var tf2 = state.trefoils[t2];
        if (tf2.respawnTimer > 0) continue;
        if (torusDelta(rg.x, rg.y, tf2.x, tf2.y).dist < 11) {
          addScore(500, tf2.x, tf2.y - 6, '#39ff9c');
          state.annihilations++;
          SFX.banish(3);
          state.shake = 0.2;
          spawnToast('DEFECT PAIR ANNIHILATED! +500', '#39ff9c', 1.7);
          spawnParticles(tf2.x, tf2.y, '#ff8a3d', 16, 75, 0.55);
          spawnParticles(tf2.x, tf2.y, '#ff47a3', 16, 75, 0.55);
          tf2.respawnTimer = 4.5;
          // Respawn rogue far away
          var newR = safeSpot(90);
          rg.x = newR.x;
          rg.y = newR.y;
          break;
        }
      }
    }

    // --- Jammed Cell Clusters (Epithelial Asteroids) ---
    for (var ji = state.jammed.length - 1; ji >= 0; ji--) {
      var jm = state.jammed[ji];
      jm.rot += jm.rotSpeed * dt;
      jm.x = wrapX(jm.x + jm.vx * dt);
      jm.y = wrapY(jm.y + jm.vy * dt);

      var jd = torusDelta(p.x, p.y, jm.x, jm.y);
      if (jd.dist < jm.radius + 5.5) {
        if (inOverdrive) {
          // Smash jammed cluster to UNJAM it!
          state.jammed.splice(ji, 1);
          state.unjammedCount++;
          p.atp = Math.min(100, p.atp + 12);
          addScore(150, jm.x, jm.y - 6, '#ff9d2e');
          SFX.smash();
          state.shake = 0.16;
          spawnPopup('UNJAMMED!', jm.x, jm.y + 4, '#ffd13b');
          spawnParticles(jm.x, jm.y, '#94a3b8', 14, 70, 0.55);
          spawnParticles(jm.x, jm.y, '#ffd13b', 8, 55, 0.45);
        } else {
          // Bounce off jammed barrier & lose a little ATP
          var jnx = jd.dist > 0.1 ? -jd.dx / jd.dist : 1;
          var jny = jd.dist > 0.1 ? -jd.dy / jd.dist : 0;
          p.vx = jnx * 55;
          p.vy = jny * 55;
          p.x = wrapX(p.x + jnx * 3);
          p.y = wrapY(p.y + jny * 3);
          if (p.invulnTimer <= 0) {
            p.atp = Math.max(1, p.atp - 6);
            spawnPopup('JAMMED!', jm.x, jm.y - 8, '#cbd5e1');
            SFX.smash();
          }
        }
      }
    }

    updateParticlesAndPopups(dt);
  }

  function updateParticlesAndPopups(dt) {
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.25, dt);
      pt.vy *= Math.pow(0.25, dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (var k = state.popups.length - 1; k >= 0; k--) {
      var pop = state.popups[k];
      pop.y -= 16 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(k, 1);
    }
  }

  // --------------------------------------------------------------------------
  // Nematic Director Field — Q-Tensor Superposition of +1/2 & -1/2 Defects
  // --------------------------------------------------------------------------
  // In 2D nematics (head-tail symmetric, n === -n), double-angle Q-tensor
  // superposition (cos 2*theta, sin 2*theta) eliminates branch-cut glitches:
  //   +1/2 comet pointing along alpha:  2*theta = phi + alpha + PI
  //     -> wraps perpendicularly across rounded nose (phi=alpha),
  //        streams straight back along comet tail (phi=alpha+PI).
  //   -1/2 trefoil with prongs at rot:  2*theta = 3*rot - phi
  //     -> points radially along rot, rot+2PI/3, rot+4PI/3,
  //        forms concave hyperbolic arches between prongs.
  function getAmbientDirectorAngle(x, y) {
    if (state.pegTimer > 0) {
      return state.directorAngle;
    }
    return state.directorAngle + 0.22 * Math.sin(x * 0.022 + state.time * 0.7) * Math.cos(y * 0.026 - state.time * 0.45);
  }

  function sampleNematicField(x, y) {
    var pegActive = state.pegTimer > 0;
    var bgAngle = getAmbientDirectorAngle(x, y);
    var bgWeight = pegActive ? 0.95 : 0.20;
    var qx = bgWeight * Math.cos(2 * bgAngle);
    var qy = bgWeight * Math.sin(2 * bgAngle);

    var plusInfluence = 0;
    var minusInfluence = 0;
    var rogueInfluence = 0;
    var minDist = 9999;

    if (state.mode === 'TITLE') {
      for (var ai = 0; ai < attractEntities.length; ai++) {
        var ae = attractEntities[ai];
        var ad = torusDelta(ae.x, ae.y, x, y);
        if (ad.dist < minDist) minDist = ad.dist;
        if (ad.dist < 1.5) continue;
        var aphi = Math.atan2(ad.dy, ad.dx);
        var arn = ad.dist / 42;
        var aw = 2.8 / (arn * arn + 0.07);
        if (ae.kind === '+1/2') {
          var a2 = aphi + ae.rot + Math.PI;
          qx += aw * Math.cos(a2);
          qy += aw * Math.sin(a2);
          if (aw > plusInfluence) plusInfluence = aw;
        } else {
          var m2 = 3 * ae.rot - aphi;
          qx += aw * Math.cos(m2);
          qy += aw * Math.sin(m2);
          if (aw > minusInfluence) minusInfluence = aw;
        }
      }
    } else {
      // 1. Player +1/2 Comet Defect (strong curvature lock around player)
      var p = state.player;
      if (p) {
        var pd = torusDelta(p.x, p.y, x, y);
        if (pd.dist < minDist) minDist = pd.dist;
        if (pd.dist >= 1.5) {
          var pphi = Math.atan2(pd.dy, pd.dx);
          var prn = pd.dist / 50;
          var pw = 3.6 / (prn * prn + 0.06);
          var p2 = pphi + p.angle + Math.PI;
          qx += pw * Math.cos(p2);
          qy += pw * Math.sin(p2);
          plusInfluence = pw;
        }
      }

      // 2. -1/2 Trefoil Defects (three-fold hyperbolic symmetry)
      for (var ti = 0; ti < state.trefoils.length; ti++) {
        var tf = state.trefoils[ti];
        if (tf.respawnTimer > 0) continue;
        var td = torusDelta(tf.x, tf.y, x, y);
        if (td.dist < minDist) minDist = td.dist;
        if (td.dist < 1.5) continue;
        var tphi = Math.atan2(td.dy, td.dx);
        var trn = td.dist / 40;
        var tw = 2.8 / (trn * trn + 0.07);
        var t2 = 3 * tf.rot - tphi;
        qx += tw * Math.cos(t2);
        qy += tw * Math.sin(t2);
        if (tw > minusInfluence) minusInfluence = tw;
      }

      // 3. Rogue +1/2 Comets
      for (var ri = 0; ri < state.rogues.length; ri++) {
        var rg = state.rogues[ri];
        var rd = torusDelta(rg.x, rg.y, x, y);
        if (rd.dist < minDist) minDist = rd.dist;
        if (rd.dist < 1.5) continue;
        var rphi = Math.atan2(rd.dy, rd.dx);
        var rrn = rd.dist / 32;
        var rw = 2.2 / (rrn * rrn + 0.08);
        var r2 = rphi + rg.angle + Math.PI;
        qx += rw * Math.cos(r2);
        qy += rw * Math.sin(r2);
        if (rw > rogueInfluence) rogueInfluence = rw;
      }
    }

    var theta = 0.5 * Math.atan2(qy, qx);
    return {
      angle: theta,
      minDist: minDist,
      plusInf: plusInfluence,
      minusInf: minusInfluence,
      rogueInf: rogueInfluence
    };
  }

  function angleToPolScopeColor(theta) {
    // Map nematic orientation [0, pi) to birefringence rainbow hue
    var norm = ((theta % Math.PI) + Math.PI) % Math.PI;
    var hue = Math.round((norm / Math.PI) * 360);
    return 'hsl(' + hue + ', 90%, 56%)';
  }

  function drawNematicBackdrop() {
    var gx = 10;
    var gy = 9;
    var pegActive = state.pegTimer > 0;
    var inOd = state.player && state.player.overdriveTimer > 0;
    ctx.lineWidth = 1.15;

    for (var y = PLAY_Y + 5; y < H - 2; y += gy) {
      for (var x = 5; x < W - 2; x += gx) {
        var f = sampleNematicField(x, y);
        // Leave natural dark isotropic core right at defect singularities
        if (f.minDist < 5.2) continue;

        var ang = f.angle;
        var len = pegActive ? 4.4 : 4.1;
        var dx = Math.cos(ang) * len;
        var dy = Math.sin(ang) * len;

        if (polScopeMode) {
          ctx.strokeStyle = angleToPolScopeColor(ang);
          ctx.globalAlpha = Math.min(0.88, 0.55 + Math.min(0.33, (f.plusInf + f.minusInf) * 0.06));
        } else {
          // Stress-brightened fluorescence microscopy microtubules
          var pGlow = Math.min(1, f.plusInf / 5.5);
          var mGlow = Math.min(1, f.minusInf / 4.8);
          var rGlow = Math.min(1, f.rogueInf / 4.5);

          if (pGlow >= mGlow && pGlow >= rGlow && pGlow > 0.18) {
            if (inOd) {
              ctx.strokeStyle = pGlow > 0.55 ? '#ffaa33' : '#b8621b';
            } else {
              ctx.strokeStyle = pGlow > 0.55 ? '#48e5ff' : '#2498ba';
            }
            ctx.globalAlpha = 0.55 + pGlow * 0.35;
          } else if (mGlow >= rGlow && mGlow > 0.18) {
            if (inOd) {
              ctx.strokeStyle = mGlow > 0.55 ? '#5cc8ff' : '#286eb5';
            } else {
              ctx.strokeStyle = mGlow > 0.55 ? '#f062b8' : '#9c3678';
            }
            ctx.globalAlpha = 0.52 + mGlow * 0.35;
          } else if (rGlow > 0.22) {
            ctx.strokeStyle = rGlow > 0.55 ? '#ff9b4d' : '#9c4c22';
            ctx.globalAlpha = 0.50 + rGlow * 0.32;
          } else if (pegActive) {
            ctx.strokeStyle = '#268ab0';
            ctx.globalAlpha = 0.65;
          } else {
            ctx.strokeStyle = '#1d4d73';
            ctx.globalAlpha = 0.62;
          }
        }

        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // --------------------------------------------------------------------------
  // Sprite Drawing Helpers (Authentic Pixel Geometry)
  // --------------------------------------------------------------------------
  function drawComet(x, y, angle, coreColor, armColor, overdrive) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);

    // Curved parabolic +1/2 nematic director arms wrapping around the comet nose
    ctx.strokeStyle = armColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.quadraticCurveTo(6, -4, 7, 0);
    ctx.quadraticCurveTo(6, 4, -6, 5);
    ctx.stroke();

    // Inner bright +1/2 comet head
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-3, -3);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fill();

    // Hot white core pixel
    ctx.fillStyle = overdrive ? '#fff7d6' : '#ffffff';
    ctx.fillRect(0, -1, 2, 2);

    ctx.restore();
  }

  function drawTrefoil(x, y, rot, vulnerable, blinkWhite) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(rot);

    var mainCol = vulnerable ? (blinkWhite ? '#ffffff' : '#38bdf8') : '#ff47a3';
    var dimCol = vulnerable ? (blinkWhite ? '#cbd5e1' : '#1d4ed8') : '#9d174d';

    // Three-fold symmetric -1/2 trefoil arms
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 3; i++) {
      var a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
      ctx.stroke();
      // Concave nematic hyperbola arc between arms
      var aNext = ((i + 1) * Math.PI * 2) / 3;
      var aMid = (a + aNext) / 2;
      ctx.strokeStyle = dimCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5.5, Math.sin(a) * 5.5);
      ctx.quadraticCurveTo(Math.cos(aMid) * 1.5, Math.sin(aMid) * 1.5, Math.cos(aNext) * 5.5, Math.sin(aNext) * 5.5);
      ctx.stroke();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 1.6;
    }

    // Core dot
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function drawJammedCluster(jm, vulnerable) {
    ctx.save();
    ctx.translate(Math.round(jm.x), Math.round(jm.y));
    ctx.rotate(jm.rot);

    // Chunky epithelial hexagon polygon
    ctx.fillStyle = vulnerable ? '#3b2c1a' : '#1e293b';
    ctx.strokeStyle = vulnerable ? '#fbbf24' : '#7f93ad';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    var sides = 6;
    for (var i = 0; i < sides; i++) {
      var a = (i / sides) * Math.PI * 2;
      var r = jm.radius * (i % 2 === 0 ? 1.0 : 0.86);
      var px = Math.cos(a) * r;
      var py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner packed cell junction lines (Voronoi-ish epithelial feel)
    ctx.strokeStyle = vulnerable ? '#f59e0b' : '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -2); ctx.lineTo(0, 0); ctx.lineTo(4, -3);
    ctx.moveTo(0, 0); ctx.lineTo(1, 5);
    ctx.stroke();

    ctx.restore();
  }

  function drawBonusItem(bi) {
    var x = Math.round(bi.x);
    var y = Math.round(bi.y + Math.sin(bi.phase) * 1.8);
    // Blink when about to expire
    if (bi.life < 2.5 && Math.floor(state.time * 12) % 2 === 0) return;

    if (bi.kind === 'CLARK') {
      // Adorable 8-bit pixel Guinea Pig sprite!
      ctx.fillStyle = '#d99b66';
      ctx.fillRect(x - 5, y - 3, 10, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 3, 4, 6); // cute white band
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x + 2, y - 4, 2, 2); // ear
      ctx.fillStyle = '#111827';
      ctx.fillRect(x + 3, y - 1, 1, 1); // eye
      ctx.fillStyle = '#ffb6c1';
      ctx.fillRect(x + 5, y, 1, 1); // pink nose
      drawText('CLARK', x, y - 11, '#ffb6c1', 1, 'center');
      return;
    }

    var col = bi.kind === 'PEP' ? '#ff6b9d' : (bi.kind === 'PEG' ? '#38f2ff' : '#a3ff3b');
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5.5, y - 4.5, 11, 9);
    ctx.fillStyle = '#0c1424';
    ctx.fillRect(x - 5, y - 4, 10, 8);
    ctx.fillStyle = col;
    ctx.fillRect(x - 2, y - 2, 4, 4);
    drawText(bi.kind, x, y - 12, col, 1, 'center');
  }

  // --------------------------------------------------------------------------
  // HUD Rendering (Retro Arcade Top Strip + Peredox Bar + Order S)
  // --------------------------------------------------------------------------
  function drawHUD() {
    ctx.fillStyle = '#090e1a';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#1e304c';
    ctx.fillRect(0, HUD_H - 1, W, 1);

    // Score & Wave
    drawText('SCR ' + String(state.score).padStart(5, '0'), 4, 3, '#f8fafc', 1, 'left');
    drawText('W' + state.wave, 4, 12, '#7dd3fc', 1, 'left');

    // Lives (tiny +1/2 comet icons)
    for (var l = 0; l < state.lives; l++) {
      ctx.fillStyle = '#38f2ff';
      ctx.fillRect(24 + l * 7, 13, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(27 + l * 7, 14, 1, 1);
    }

    var p = state.player;
    if (!p) {
      drawText('HI ' + String(highScore).padStart(5, '0'), W - 4, 7, '#ffd13b', 1, 'right');
      return;
    }

    // ATP Energy Bar (Center-Left)
    var atpX = 76;
    var atpW = 68;
    var lowAtp = p.atp <= 22 && Math.floor(state.time * 10) % 2 === 0;
    drawText('ATP', atpX, 3, lowAtp ? '#ff4d4d' : '#ffd13b', 1, 'left');
    ctx.fillStyle = '#162033';
    ctx.fillRect(atpX + 20, 3, atpW, 6);
    var atpFill = Math.round((p.atp / 100) * atpW);
    ctx.fillStyle = p.atp <= 22 ? '#ff4d4d' : (state.tmreTimer > 0 ? '#ff6b9d' : '#ffd13b');
    ctx.fillRect(atpX + 20, 3, atpFill, 6);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(atpX + 19.5, 2.5, atpW + 1, 7);

    // Kinesin Overdrive Power Bar (Center-Left bottom row)
    var inOd = p.overdriveTimer > 0;
    var readyBlink = !inOd && p.glycoCharge >= 35 && Math.floor(state.time * 4) % 2 === 0;
    var driveLbl = inOd ? 'BOOST!' : (p.glycoCharge >= 35 ? (readyBlink ? 'READY!' : 'DRIVE') : 'DRIVE');
    var driveCol = inOd ? '#ff9d2e' : (p.glycoCharge >= 35 ? '#39ff9c' : '#64748b');
    drawText(driveLbl, atpX, 12, driveCol, 1, 'left');
    ctx.fillStyle = '#162033';
    ctx.fillRect(atpX + 38, 12, 50, 6);
    var barRatio = inOd ? Math.min(1, p.overdriveTimer / 6.2) : (p.glycoCharge / 100);
    ctx.fillStyle = inOd ? '#ff6b2b' : (p.glycoCharge >= 35 ? '#39ff9c' : '#2dd4bf');
    ctx.fillRect(atpX + 38, 12, Math.round(barRatio * 50), 6);
    ctx.strokeStyle = inOd ? '#ff9d2e' : (p.glycoCharge >= 35 ? '#39ff9c' : '#334155');
    ctx.strokeRect(atpX + 37.5, 11.5, 51, 7);

    // Order Parameter S & Active Buff Badges (Right)
    var sStr = 'S=' + p.orderS.toFixed(2);
    drawText(sStr, W - 4, 3, p.alignedBonus ? '#39ff9c' : '#94a3b8', 1, 'right');

    var badgeText = '';
    var badgeCol = '#ffd13b';
    if (state.kinesinTimer > 0) { badgeText = '2X KIN'; badgeCol = '#a3ff3b'; }
    else if (state.pegTimer > 0) { badgeText = 'PEG LANE'; badgeCol = '#38f2ff'; }
    else if (state.tmreTimer > 0) { badgeText = 'ATP REGEN'; badgeCol = '#ff6b9d'; }
    else if (p.alignedBonus) { badgeText = '1.5X ORD'; badgeCol = '#39ff9c'; }
    else { badgeText = 'HI ' + String(highScore).padStart(5, '0'); badgeCol = '#64748b'; }
    drawText(badgeText, W - 4, 12, badgeCol, 1, 'right');
  }

  // --------------------------------------------------------------------------
  // Main Render Loop
  // --------------------------------------------------------------------------
  function render() {
    ctx.save();

    // Screen shake offset
    if (state.shake > 0) {
      var sx = Math.round((Math.random() - 0.5) * 5);
      var sy = Math.round((Math.random() - 0.5) * 5);
      ctx.translate(sx, sy);
    }

    // Background fill
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, W, H);

    // Nematic microtubule director field
    drawNematicBackdrop();

    if (state.mode === 'TITLE') {
      renderTitleScreen();
      ctx.restore();
      return;
    }

    // Pellets (ATP & 2-NBDG) with crisp dark contrast halo over the live nematic field
    for (var pi = 0; pi < state.pellets.length; pi++) {
      var pel = state.pellets[pi];
      var px = Math.round(pel.x);
      var py = Math.round(pel.y);
      if (pel.isSuper) {
        var r = 3 + Math.round(Math.sin(pel.phase) * 0.8);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.75)';
        ctx.fillRect(px - r - 2, py - r - 2, (r + 2) * 2, (r + 2) * 2);
        ctx.fillStyle = 'rgba(57, 255, 156, 0.28)';
        ctx.fillRect(px - r - 1, py - r - 1, (r + 1) * 2, (r + 1) * 2);
        ctx.fillStyle = '#39ff9c';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      } else {
        ctx.fillStyle = 'rgba(6, 10, 20, 0.78)';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = '#ffd13b';
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // Bonus Pickup
    if (state.bonusItem) {
      drawBonusItem(state.bonusItem);
    }

    var p = state.player;
    var inOd = p && p.overdriveTimer > 0;
    var odEnding = inOd && p.overdriveTimer < 1.6 && Math.floor(state.time * 12) % 2 === 0;

    // Jammed Cell Clusters
    for (var ji = 0; ji < state.jammed.length; ji++) {
      drawJammedCluster(state.jammed[ji], inOd);
    }

    // Faint attraction field-lines between Player and nearby -1/2 Trefoils
    if (p && !inOd && state.mode === 'PLAYING') {
      for (var fl = 0; fl < state.trefoils.length; fl++) {
        var tfl = state.trefoils[fl];
        if (tfl.respawnTimer > 0) continue;
        var d = torusDelta(p.x, p.y, tfl.x, tfl.y);
        if (d.dist < 56 && Math.abs(p.x - tfl.x) < 70 && Math.abs(p.y - tfl.y) < 70) {
          ctx.strokeStyle = 'rgba(255, 71, 163, 0.28)';
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tfl.x, tfl.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // -1/2 Trefoils
    for (var ti = 0; ti < state.trefoils.length; ti++) {
      var tf = state.trefoils[ti];
      if (tf.respawnTimer > 0) continue;
      drawTrefoil(tf.x, tf.y, tf.rot, inOd, odEnding);
    }

    // Rogue +1/2 Comets
    for (var ri = 0; ri < state.rogues.length; ri++) {
      var rg = state.rogues[ri];
      drawComet(rg.x, rg.y, rg.angle, '#ff8a3d', '#9a3412', false);
    }

    // Player +1/2 Comet & Trail
    if (p) {
      for (var tr = 0; tr < p.trail.length; tr++) {
        var seg = p.trail[tr];
        ctx.globalAlpha = Math.max(0.1, seg.life * 2.5);
        ctx.fillStyle = inOd ? '#ff9d2e' : (polScopeMode ? '#39ff9c' : '#38f2ff');
        ctx.fillRect(Math.round(seg.x) - 1, Math.round(seg.y) - 1, 2, 2);
      }
      ctx.globalAlpha = 1;

      var blinkSkip = p.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0;
      if (!blinkSkip) {
        var coreCol = inOd ? '#ffb020' : (polScopeMode ? angleToPolScopeColor(p.angle) : '#38f2ff');
        var armCol = inOd ? '#ff5722' : (polScopeMode ? '#ffffff' : '#0ea5e9');
        drawComet(p.x, p.y, p.angle, coreCol, armCol, inOd);
      }
    }

    // Particles
    for (var pt = 0; pt < state.particles.length; pt++) {
      var part = state.particles[pt];
      ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
      ctx.fillStyle = part.color;
      ctx.fillRect(Math.round(part.x), Math.round(part.y), part.size, part.size);
    }
    ctx.globalAlpha = 1;

    // Score Popups
    for (var po = 0; po < state.popups.length; po++) {
      var pop = state.popups[po];
      drawTextShadow(pop.text, pop.x, pop.y, pop.color, 1, 'center');
    }

    // Screen Flash
    if (state.flash > 0) {
      ctx.globalAlpha = state.flash * 1.4;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, PLAY_Y, W, PLAY_H);
      ctx.globalAlpha = 1;
    }

    // HUD
    drawHUD();

    // Toast Notification Banner
    if (state.toast && state.mode !== 'GAMEOVER') {
      var ty = PLAY_Y + 8;
      drawTextShadow(state.toast.text, W / 2, ty, state.toast.color, 1, 'center');
    }

    // Overlays
    if (state.mode === 'WAVECLEAR') {
      ctx.fillStyle = 'rgba(6, 10, 20, 0.55)';
      ctx.fillRect(46, 78, W - 92, 44);
      ctx.strokeStyle = '#38f2ff';
      ctx.strokeRect(46.5, 78.5, W - 93, 43);
      drawTextShadow('WAVE ' + state.wave + ' CLEARED!', W / 2, 88, '#38f2ff', 1, 'center');
      drawTextShadow('NEXT BEND INSTABILITY...', W / 2, 104, '#ffd13b', 1, 'center');
    } else if (state.mode === 'PAUSED') {
      ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
      ctx.fillRect(0, PLAY_Y, W, PLAY_H);
      drawTextShadow('PAUSED', W / 2, 86, '#38f2ff', 2, 'center');
      drawTextShadow('PRESS P OR CLICK TO RESUME', W / 2, 114, '#cbd5e1', 1, 'center');
    } else if (state.mode === 'GAMEOVER') {
      renderGameOver();
    }

    ctx.restore();
  }

  function renderTitleScreen() {
    // Live attract-mode defects gliding behind title
    for (var i = 0; i < attractEntities.length; i++) {
      var ae = attractEntities[i];
      if (ae.kind === '+1/2') drawComet(ae.x, ae.y, ae.rot, '#38f2ff', '#0ea5e9', false);
      else drawTrefoil(ae.x, ae.y, ae.rot, false, false);
    }

    ctx.fillStyle = 'rgba(6, 10, 20, 0.62)';
    ctx.fillRect(0, 0, W, H);

    // Retro Marquee Title
    var pulse = Math.sin(state.time * 4) * 1.5;
    drawTextShadow('HALF CHARGE', W / 2, 26 + pulse, '#38f2ff', 2, 'center', '#0c4a6e');
    drawTextShadow('HERO', W / 2, 48 + pulse, '#ffd13b', 2, 'center', '#7c2d12');
    drawText('ACTIVE NEMATICS X BIOENERGETICS', W / 2, 72, '#94a3b8', 1, 'center');

    // Mini Sprite Legend Row
    drawComet(64, 98, 0, '#38f2ff', '#0ea5e9', false);
    drawText('YOU +1/2', 76, 95, '#38f2ff', 1, 'left');

    ctx.fillStyle = '#ffd13b';
    ctx.fillRect(142, 97, 3, 3);
    drawText('ATP FUEL', 150, 95, '#ffd13b', 1, 'left');

    drawTrefoil(228, 98, state.time * 1.5, false, false);
    drawText('-1/2 AVOID', 239, 95, '#ff47a3', 1, 'left');

    // Blinking Start Prompt
    if (Math.floor(state.time * 2.5) % 2 === 0) {
      drawTextShadow('PRESS ENTER OR TAP TO PLAY', W / 2, 126, '#39ff9c', 1, 'center');
    }

    drawText('ARROWS: STEER+THRUST   SPACE: OVERDRIVE', W / 2, 148, '#cbd5e1', 1, 'center');
    if (highScore > 0) {
      drawText('HIGH SCORE: ' + highScore, W / 2, 166, '#ffd13b', 1, 'center');
    }
    drawText(polScopeMode ? 'POLSCOPE MODE ACTIVE!' : 'HINT: TRY A CLASSIC ARCADE CODE...', W / 2, 184, polScopeMode ? '#39ff9c' : '#475569', 1, 'center');

    if (state.toast) {
      drawTextShadow(state.toast.text, W / 2, 8, state.toast.color, 1, 'center');
    }
  }

  function renderGameOver() {
    ctx.fillStyle = 'rgba(5, 8, 16, 0.86)';
    ctx.fillRect(0, PLAY_Y, W, PLAY_H);

    drawTextShadow(state.newRecord ? 'NEW LAB RECORD!' : 'EXPERIMENT COMPLETE', W / 2, 34, state.newRecord ? '#ffd13b' : '#ff47a3', 1, 'center');
    drawTextShadow('SCORE ' + state.score + '   WAVE ' + state.wave, W / 2, 50, '#ffffff', 1, 'center');

    // Lab Notebook Metabolic Profile Box
    ctx.fillStyle = '#0d1526';
    ctx.fillRect(24, 66, W - 48, 62);
    ctx.strokeStyle = '#294063';
    ctx.strokeRect(24.5, 66.5, W - 49, 61);

    var totalT = Math.max(0.1, state.glycoTime + state.oxphosTime);
    var odPct = Math.round((state.glycoTime / totalT) * 100);
    var profile = odPct >= 40 ? 'EXTENSILE SPRINTER' : (odPct >= 18 ? 'ACTIVE CRUISER' : 'STEADY DRIFTER');

    drawText('LAB NOTEBOOK STAMP', W / 2, 73, '#38f2ff', 1, 'center');
    drawText('PROFILE: ' + profile, W / 2, 86, '#ffd13b', 1, 'center');
    drawText('OVERDRIVE: ' + odPct + '%   MAX S: ' + state.maxOrderS.toFixed(2), W / 2, 99, '#cbd5e1', 1, 'center');
    drawText('UNJAMMED: ' + state.unjammedCount + '   ANNIHILATIONS: ' + state.annihilations, W / 2, 112, '#94a3b8', 1, 'center');

    // Rotating Science Tip (wrapped cleanly to 2 lines if needed)
    var tip = SCIENCE_TIPS[state.tipIndex % SCIENCE_TIPS.length];
    if (tip.length > 44) {
      var splitAt = tip.lastIndexOf(' ', 44);
      drawText(tip.slice(0, splitAt), W / 2, 138, '#7dd3fc', 1, 'center');
      drawText(tip.slice(splitAt + 1), W / 2, 148, '#7dd3fc', 1, 'center');
    } else {
      drawText(tip, W / 2, 143, '#7dd3fc', 1, 'center');
    }

    if (Math.floor(state.time * 2.5) % 2 === 0) {
      drawTextShadow('PRESS ENTER OR TAP TO PLAY AGAIN', W / 2, 174, '#39ff9c', 1, 'center');
    }
  }

  // --------------------------------------------------------------------------
  // Toolbar & Mobile Touch Button Wiring
  // --------------------------------------------------------------------------
  var btnMute = document.getElementById('btn-mute');
  var btnScanlines = document.getElementById('btn-scanlines');
  var btnPause = document.getElementById('btn-pause');
  var btnRestart = document.getElementById('btn-restart');
  var crtFrame = document.getElementById('crt-frame');

  function toggleMute() {
    isMuted = !isMuted;
    updateToolbarButtons();
  }

  function updateToolbarButtons() {
    if (btnMute) {
      btnMute.textContent = isMuted ? 'SFX: OFF' : 'SFX: ON';
      btnMute.classList.toggle('is-active', !isMuted);
    }
    if (btnPause) {
      btnPause.textContent = state.mode === 'PAUSED' ? 'RESUME' : 'PAUSE';
      btnPause.classList.toggle('is-active', state.mode === 'PAUSED');
    }
  }

  if (btnMute) btnMute.addEventListener('click', function () { toggleMute(); btnMute.blur(); });
  if (btnScanlines && crtFrame) {
    btnScanlines.addEventListener('click', function () {
      var on = crtFrame.classList.toggle('scanlines');
      btnScanlines.textContent = on ? 'CRT: ON' : 'CRT: OFF';
      btnScanlines.classList.toggle('is-active', on);
      btnScanlines.blur();
    });
  }
  if (btnPause) {
    btnPause.addEventListener('click', function () {
      if (state.mode === 'PLAYING') state.mode = 'PAUSED';
      else if (state.mode === 'PAUSED') state.mode = 'PLAYING';
      updateToolbarButtons();
      btnPause.blur();
    });
  }
  if (btnRestart) {
    btnRestart.addEventListener('click', function () {
      startNewGame();
      btnRestart.blur();
    });
  }

  // Multi-Touch / Mouse Pad Controls (with pointer capture for smooth thumb hold)
  function bindTouchBtn(id, keyName) {
    var el = document.getElementById(id);
    if (!el) return;
    var activePointerId = null;

    function press(e) {
      e.preventDefault();
      ensureAudio();
      if (state.mode === 'TITLE' || state.mode === 'GAMEOVER') {
        startNewGame();
        return;
      }
      activePointerId = e.pointerId;
      if (el.setPointerCapture && e.pointerId !== undefined) {
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      keys[keyName] = true;
      el.classList.add('pressed');
    }

    function release(e) {
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) {
        return;
      }
      activePointerId = null;
      keys[keyName] = false;
      el.classList.remove('pressed');
    }

    el.addEventListener('pointerdown', press, { passive: false });
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  bindTouchBtn('pad-left', 'left');
  bindTouchBtn('pad-right', 'right');
  bindTouchBtn('pad-thrust', 'up');
  bindTouchBtn('pad-glyco', 'boost');

  // Clear stuck keys if user switches tabs or phone locks
  window.addEventListener('blur', function () {
    keys.left = keys.right = keys.up = keys.down = keys.boost = false;
    var pads = document.querySelectorAll('.touch-pad-btn.pressed');
    for (var i = 0; i < pads.length; i++) pads[i].classList.remove('pressed');
  });

  // Secret mobile-friendly PolScope Easter egg: tap the cabinet LED 5 times
  var ledEl = document.querySelector('.cabinet-led');
  var ledTaps = 0;
  var ledTapTimer = null;
  if (ledEl) {
    ledEl.style.cursor = 'pointer';
    ledEl.addEventListener('click', function () {
      ensureAudio();
      ledTaps++;
      clearTimeout(ledTapTimer);
      ledTapTimer = setTimeout(function () { ledTaps = 0; }, 1600);
      if (ledTaps >= 5) {
        ledTaps = 0;
        polScopeMode = !polScopeMode;
        SFX.konami();
        spawnToast(polScopeMode ? 'POLSCOPE RAINBOW MODE ON!' : 'FLUORESCENCE MODE RESTORED', '#39ff9c', 2.4);
      }
    });
  }

  updateToolbarButtons();

  // --------------------------------------------------------------------------
  // Fixed-Safe Animation Loop
  // --------------------------------------------------------------------------
  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
