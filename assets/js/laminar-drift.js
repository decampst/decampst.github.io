/* ============================================================================
 * LAMINAR DRIFT — Light Glassmorphic Microfluidic Cell Sorting Game
 * High-DPI HTML5 Canvas + Real Laminar Flow/Separatrix Physics + Web Audio API
 * ============================================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('laminar-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  // Logical coordinate space (16:10), rendered at Hi-DPI
  var W = 960;
  var H = 600;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function setupHiDPI() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  setupHiDPI();
  window.addEventListener('resize', setupHiDPI);

  // Storage keys
  var KEY_HI_SCORE = 'laminarDrift_highScore_v1';
  var KEY_BEST_TIME = 'laminarDrift_bestTime_v1';
  var KEY_BEST_SORTED = 'laminarDrift_bestSorted_v1';

  var highScore = 0;
  var bestTime = 0;
  var bestSorted = 0;
  try {
    highScore = parseInt(localStorage.getItem(KEY_HI_SCORE) || '0', 10) || 0;
    bestTime = parseFloat(localStorage.getItem(KEY_BEST_TIME) || '0') || 0;
    bestSorted = parseInt(localStorage.getItem(KEY_BEST_SORTED) || '0', 10) || 0;
  } catch (e) { /* ignore */ }

  // --------------------------------------------------------------------------
  // Chip Geometry Constants
  // --------------------------------------------------------------------------
  var HUD_H = 62;
  var CH_TOP = 290;
  var CH_BOT = 410;
  var CH_MID = 350;
  var CH_HALF = 60;

  var LASER_X = 374;
  var JET_X = 538;
  var FORK_START_X = 584;
  var APEX_X = 656;
  var APEX_Y = 370; // slightly below centerline so focused flow naturally takes WASTE
  var SCORE_LINE_X = 720;

  // Outlet centerlines at x = W (960)
  var WASTE_OUT_TOP = 244;
  var WASTE_OUT_BOT = 334;
  var WASTE_OUT_MID = 289;

  var SORT_OUT_TOP = 434;
  var SORT_OUT_BOT = 544;
  var SORT_OUT_MID = 489;

  // Upper-right "Image Phenotype" viewer bounds (cleanly above Waste branch)
  var PHENO_BOX = { x: 716, y: 74, w: 226, h: 152 };

  // Lower-left Live Gate Scatter Plot bounds (cleanly below main channel)
  var PLOT_BOX = { x: 18, y: 448, w: 214, h: 136 };

  // --------------------------------------------------------------------------
  // Optical Themes (Easter Egg / Microscopy Illumination Modes)
  // --------------------------------------------------------------------------
  var OPTIC_MODES = ['GLASS', 'FLUOR', 'PHASE'];
  var OPTIC_LABELS = { GLASS: 'GLASS', FLUOR: 'DARK-FL', PHASE: 'PHASE' };
  var opticIndex = 0;

  var THEMES = {
    GLASS: {
      bgTop: '#f8fbff',
      bgBot: '#e5f0f9',
      grid: 'rgba(14, 116, 144, 0.065)',
      channelFill: 'rgba(255, 255, 255, 0.80)',
      channelInner: 'rgba(224, 242, 254, 0.28)',
      wallStroke: 'rgba(14, 116, 144, 0.44)',
      wallHighlight: 'rgba(255, 255, 255, 0.92)',
      streamline: 'rgba(2, 132, 199, 0.18)',
      separatrix: 'rgba(14, 116, 144, 0.30)',
      tracer: 'rgba(14, 165, 233, 0.35)',
      hudBg: 'rgba(255, 255, 255, 0.88)',
      hudBorder: 'rgba(14, 116, 144, 0.18)',
      cardBg: 'rgba(255, 255, 255, 0.86)',
      cardBorder: 'rgba(14, 116, 144, 0.24)',
      textMain: '#0f172a',
      textMuted: '#64748b',
      textAccent: '#0369a1',
      meterBg: 'rgba(148, 163, 184, 0.22)',
      laser: 'rgba(6, 182, 212, 0.22)',
      laserCore: 'rgba(2, 132, 199, 0.65)',
      sortZoneFill: 'rgba(2, 132, 199, 0.05)',
      sortZoneBorder: 'rgba(2, 132, 199, 0.28)',
      jetColor: 'rgba(2, 132, 199, ',
      wasteLabel: '#64748b',
      sortLabel: '#059669',
      overlayBg: 'rgba(241, 247, 253, 0.86)'
    },
    FLUOR: {
      bgTop: '#070c16',
      bgBot: '#0c1526',
      grid: 'rgba(56, 189, 248, 0.06)',
      channelFill: 'rgba(14, 24, 42, 0.86)',
      channelInner: 'rgba(14, 165, 233, 0.07)',
      wallStroke: 'rgba(56, 189, 248, 0.45)',
      wallHighlight: 'rgba(186, 230, 253, 0.25)',
      streamline: 'rgba(56, 189, 248, 0.20)',
      separatrix: 'rgba(148, 163, 184, 0.35)',
      tracer: 'rgba(125, 211, 252, 0.38)',
      hudBg: 'rgba(10, 17, 30, 0.90)',
      hudBorder: 'rgba(56, 189, 248, 0.22)',
      cardBg: 'rgba(11, 19, 34, 0.90)',
      cardBorder: 'rgba(56, 189, 248, 0.30)',
      textMain: '#f1f5f9',
      textMuted: '#94a3b8',
      textAccent: '#38bdf8',
      meterBg: 'rgba(51, 65, 85, 0.65)',
      laser: 'rgba(56, 242, 255, 0.16)',
      laserCore: 'rgba(56, 242, 255, 0.72)',
      sortZoneFill: 'rgba(56, 189, 248, 0.07)',
      sortZoneBorder: 'rgba(56, 189, 248, 0.32)',
      jetColor: 'rgba(56, 242, 255, ',
      wasteLabel: '#94a3b8',
      sortLabel: '#34d399',
      overlayBg: 'rgba(7, 12, 22, 0.86)'
    },
    PHASE: {
      bgTop: '#eceff3',
      bgBot: '#dde3eb',
      grid: 'rgba(51, 65, 85, 0.08)',
      channelFill: 'rgba(246, 248, 250, 0.84)',
      channelInner: 'rgba(148, 163, 184, 0.14)',
      wallStroke: 'rgba(51, 65, 85, 0.55)',
      wallHighlight: 'rgba(255, 255, 255, 0.95)',
      streamline: 'rgba(71, 85, 105, 0.20)',
      separatrix: 'rgba(71, 85, 105, 0.34)',
      tracer: 'rgba(71, 85, 105, 0.36)',
      hudBg: 'rgba(248, 250, 252, 0.92)',
      hudBorder: 'rgba(71, 85, 105, 0.22)',
      cardBg: 'rgba(248, 250, 252, 0.92)',
      cardBorder: 'rgba(71, 85, 105, 0.28)',
      textMain: '#1e293b',
      textMuted: '#475569',
      textAccent: '#0f172a',
      meterBg: 'rgba(100, 116, 139, 0.22)',
      laser: 'rgba(14, 165, 233, 0.18)',
      laserCore: 'rgba(3, 105, 161, 0.58)',
      sortZoneFill: 'rgba(51, 65, 85, 0.06)',
      sortZoneBorder: 'rgba(51, 65, 85, 0.32)',
      jetColor: 'rgba(3, 105, 161, ',
      wasteLabel: '#475569',
      sortLabel: '#047857',
      overlayBg: 'rgba(236, 239, 243, 0.88)'
    }
  };

  function getTheme() {
    return THEMES[OPTIC_MODES[opticIndex]];
  }

  // --------------------------------------------------------------------------
  // 3-Axis Cell Phenotype Taxonomy (4 Shapes x 4 Colors x 4 Interiors)
  // --------------------------------------------------------------------------
  var SHAPES = [
    { id: 'ROUND', label: 'ROUND' },
    { id: 'OVAL', label: 'OVAL' },
    { id: 'LOBED', label: 'LOBED' },
    { id: 'STAR', label: 'STAR' }
  ];

  var COLORS = [
    { id: 'CYAN', label: 'CYAN', stroke: '#0284c7', fill: '#06b6d4', bright: '#38f2ff', darkBg: '#0ea5e9' },
    { id: 'GREEN', label: 'GREEN', stroke: '#059669', fill: '#10b981', bright: '#39ff9c', darkBg: '#10b981' },
    { id: 'MAGENTA', label: 'MAGENTA', stroke: '#be185d', fill: '#ec4899', bright: '#ff5cb8', darkBg: '#ec4899' },
    { id: 'AMBER', label: 'AMBER', stroke: '#b45309', fill: '#f59e0b', bright: '#ffd13b', darkBg: '#f59e0b' }
  ];

  var INTERIORS = [
    { id: 'CORE', label: 'CORE' },
    { id: 'DUAL', label: 'DUAL' },
    { id: 'DOTS', label: 'PUNCT' },
    { id: 'RING', label: 'RING' }
  ];

  var SCIENCE_NOTES = [
    'Low Reynolds numbers (Re < 1) keep microfluidic flow strictly laminar—streams never turbulently mix.',
    'Image-Activated Cell Sorting (IACS) extracts morphology and subcellular features in under a millisecond.',
    'Hydrodynamic coincidence occurs when two cells enter the sort window together, trading Purity for Yield.',
    'In flow cytometry, FSC-Area vs. FSC-Height ratios flag stuck cell doublets so they can be gated out.',
    'Poiseuille flow creates a parabolic velocity profile: centerline cells move faster than near-wall cells.',
    '10 um fluorescent calibration beads align optical lasers and verify sort delay timing before live assays.'
  ];

  // --------------------------------------------------------------------------
  // Smooth Modern Lab-Instrument Web Audio Synthesizer (Zero External Assets)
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

  function playTone(freq, dur, type, vol, delay, slideTo) {
    var ac = ensureAudio();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFluidWhoosh(dur, vol) {
    var ac = ensureAudio();
    if (!ac) return;
    var now = ac.currentTime;
    var bufLen = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, bufLen, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bufLen; i++) {
      var env = Math.sin((i / bufLen) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    var src = ac.createBufferSource();
    src.buffer = buf;

    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + dur);
    filter.Q.value = 1.8;

    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  var SFX = {
    pulseJet: function () {
      // Crisp piezo click + microfluidic hydrodynamic whoosh
      playTone(1180, 0.045, 'triangle', 0.055, 0, 420);
      playFluidWhoosh(0.13, 0.07);
    },
    sortHit: function (streak) {
      // Clean glass-bell harmonic rising subtly with streak
      var semis = Math.min(streak, 12);
      var root = 523.25 * Math.pow(2, semis / 24);
      playTone(root, 0.14, 'sine', 0.075, 0);
      playTone(root * 1.5, 0.18, 'sine', 0.045, 0.035);
    },
    calBead: function () {
      playTone(659.25, 0.12, 'sine', 0.08, 0);
      playTone(880.0, 0.12, 'sine', 0.08, 0.06);
      playTone(1318.5, 0.24, 'sine', 0.085, 0.12);
    },
    falsePos: function () {
      // Muted double contamination thud
      playTone(210, 0.12, 'triangle', 0.09, 0, 145);
      playTone(165, 0.16, 'triangle', 0.085, 0.09, 118);
    },
    missedTarget: function () {
      // Soft descending instrument alert
      playTone(392, 0.11, 'sine', 0.06, 0, 294);
      playTone(294, 0.14, 'sine', 0.055, 0.08, 220);
    },
    gateShift: function () {
      // Distinct dual-tone optical intercom chime announcing new Image Phenotype
      playTone(587.33, 0.11, 'sine', 0.08, 0);
      playTone(880.0, 0.18, 'sine', 0.085, 0.10);
      playTone(1174.66, 0.22, 'triangle', 0.05, 0.19);
    },
    qcFail: function () {
      playTone(349.23, 0.18, 'triangle', 0.085, 0, 293.66);
      playTone(293.66, 0.22, 'triangle', 0.08, 0.16, 220);
      playTone(220, 0.34, 'sine', 0.08, 0.34, 164.8);
    },
    streakTier: function (tier) {
      // Cheeky retro-arcade synth fanfare escalating with streak tier (1..5)
      var riffs = [
        [523.25, 659.25],                                         // 2x
        [523.25, 659.25, 783.99],                                 // 3x
        [523.25, 659.25, 783.99, 1046.5],                         // 5x
        [587.33, 739.99, 880.0, 1174.66, 1479.98],                // 8x
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0] // 10x
      ];
      var seq = riffs[Math.min(riffs.length - 1, Math.max(0, tier - 1))];
      var wave = tier >= 3 ? 'square' : 'triangle';
      var vol = tier >= 4 ? 0.055 : 0.062;
      for (var i = 0; i < seq.length; i++) {
        playTone(seq[i], 0.11 + (i === seq.length - 1 ? 0.12 : 0), wave, vol, i * 0.055);
      }
    }
  };

  // Nerdy Sort Streak Milestones (2, 3, 5, 8, 10+ in a row)
  var STREAK_MILESTONES = {
    2: {
      tier: 1,
      title: 'BINARY FISSION!',
      sub: '2x SORT STREAK',
      primary: '#0284c7',
      accent: '#10b981',
      dur: 1.5,
      shake: 0,
      confetti: 18
    },
    3: {
      tier: 2,
      title: 'TRIPLE STAIN!',
      sub: '3x FLUORESCENCE COMBO',
      primary: '#059669',
      accent: '#ec4899',
      dur: 1.7,
      shake: 4.0,
      confetti: 30
    },
    5: {
      tier: 3,
      title: 'FIVE-SIGMA PURITY!',
      sub: '5x STATISTICAL PERFECTION',
      primary: '#7c3aed',
      accent: '#06b6d4',
      dur: 1.95,
      shake: 7.0,
      confetti: 48
    },
    8: {
      tier: 4,
      title: 'ZERO COINCIDENCE!',
      sub: '8x HIGH-THROUGHPUT LOCK',
      primary: '#db2777',
      accent: '#f59e0b',
      dur: 2.15,
      shake: 9.5,
      confetti: 68
    },
    10: {
      tier: 5,
      title: 'NATURE COVER SORT!',
      sub: '10x MONOCLONAL MASTERPIECE',
      primary: '#d97706',
      accent: '#ec4899',
      dur: 2.45,
      shake: 12.5,
      confetti: 95
    }
  };

  // --------------------------------------------------------------------------
  // Drawing Helpers
  // --------------------------------------------------------------------------
  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function formatRuntime(sec) {
    var mins = Math.floor(sec / 60);
    var rem = sec - mins * 60;
    var whole = Math.floor(rem);
    var tenths = Math.floor((rem - whole) * 10);
    return String(mins).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + '.' + tenths;
  }

  function randomPhenotype(exclude) {
    var s, c, inn;
    for (var attempt = 0; attempt < 20; attempt++) {
      s = Math.floor(Math.random() * SHAPES.length);
      c = Math.floor(Math.random() * COLORS.length);
      inn = Math.floor(Math.random() * INTERIORS.length);
      if (!exclude) break;
      // Ensure at least 2 traits differ on a fresh shift so the player clearly notices the change!
      var diffs = (s !== exclude.shape ? 1 : 0) + (c !== exclude.color ? 1 : 0) + (inn !== exclude.interior ? 1 : 0);
      if (diffs >= 2) break;
    }
    return { shape: s, color: c, interior: inn };
  }

  function isSamePhenotype(a, b) {
    return a.shape === b.shape && a.color === b.color && a.interior === b.interior;
  }

  function generateDistractor(target, runtime) {
    // Difficulty progression (~33% sooner via 1.5x pacing): early distractors differ on 2-3 traits; later include 1-trait near-misses
    var pace = runtime * 1.5;
    var roll = Math.random();
    var targetDiffs;
    if (pace < 20) {
      targetDiffs = roll < 0.65 ? 3 : 2;
    } else if (pace < 50) {
      targetDiffs = roll < 0.30 ? 3 : (roll < 0.85 ? 2 : 1);
    } else if (pace < 95) {
      targetDiffs = roll < 0.15 ? 3 : (roll < 0.55 ? 2 : 1);
    } else {
      targetDiffs = roll < 0.10 ? 3 : (roll < 0.42 ? 2 : 1);
    }

    var p = { shape: target.shape, color: target.color, interior: target.interior };
    var axes = [0, 1, 2];
    // Shuffle axes
    for (var i = axes.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = axes[i]; axes[i] = axes[j]; axes[j] = tmp;
    }
    for (var k = 0; k < targetDiffs; k++) {
      var ax = axes[k];
      if (ax === 0) p.shape = (p.shape + 1 + Math.floor(Math.random() * (SHAPES.length - 1))) % SHAPES.length;
      else if (ax === 1) p.color = (p.color + 1 + Math.floor(Math.random() * (COLORS.length - 1))) % COLORS.length;
      else p.interior = (p.interior + 1 + Math.floor(Math.random() * (INTERIORS.length - 1))) % INTERIORS.length;
    }
    return p;
  }

  // --------------------------------------------------------------------------
  // Microfluidic Branch Centerlines & Separatrix Geometry
  // --------------------------------------------------------------------------
  function smoothstep(t) {
    var c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  // Separatrix y-coordinate dividing Waste (above) from Sort (below)
  function getSeparatrixY(x) {
    if (x <= FORK_START_X) return APEX_Y;
    var t = smoothstep((x - FORK_START_X) / (APEX_X - FORK_START_X));
    return APEX_Y + (APEX_Y - APEX_Y) * t;
  }

  function getWasteCenterY(x) {
    if (x <= FORK_START_X) return 344;
    var t = smoothstep((x - FORK_START_X) / (W - FORK_START_X));
    return 344 + (WASTE_OUT_MID - 344) * t;
  }

  function getSortCenterY(x) {
    if (x <= FORK_START_X) return 388;
    var t = smoothstep((x - FORK_START_X) / (W - FORK_START_X));
    return 388 + (SORT_OUT_MID - 388) * t;
  }

  function getChannelBounds(x, branch) {
    if (x <= FORK_START_X) {
      return { top: CH_TOP, bot: CH_BOT };
    }
    var t = smoothstep((x - FORK_START_X) / (W - FORK_START_X));
    if (branch === 'SORT') {
      var sTop = APEX_Y + (SORT_OUT_TOP - APEX_Y) * Math.max(0, (x - APEX_X) / (W - APEX_X));
      var sBot = CH_BOT + (SORT_OUT_BOT - CH_BOT) * t;
      return { top: x < APEX_X ? CH_TOP : sTop, bot: sBot };
    }
    var wTop = CH_TOP + (WASTE_OUT_TOP - CH_TOP) * t;
    var wBot = APEX_Y + (WASTE_OUT_BOT - APEX_Y) * Math.max(0, (x - APEX_X) / (W - APEX_X));
    return { top: wTop, bot: x < APEX_X ? CH_BOT : wBot };
  }

  // --------------------------------------------------------------------------
  // Game State
  // --------------------------------------------------------------------------
  var cvOverlay = true;
  var state = null;
  var attractCells = [];
  var tracers = [];

  function initTracers() {
    tracers = [];
    for (var i = 0; i < 42; i++) {
      tracers.push({
        x: Math.random() * W,
        lane: -0.78 + Math.random() * 1.56,
        y: CH_MID,
        branch: null,
        len: 10 + Math.random() * 14
      });
    }
  }
  initTracers();

  function createInitialState(mode) {
    var startPheno = randomPhenotype(null);
    return {
      mode: mode || 'TITLE', // TITLE | PLAYING | PAUSED | GAMEOVER
      time: 0,
      runtime: 0,
      score: 0,
      streak: 0,
      maxStreak: 0,
      tp: 0,
      fp: 0,
      fn: 0,
      tn: 0,
      calBeadsSorted: 0,
      qcEff: 100,
      qcFloor: 50,
      graceEvents: 5,
      gatesMastered: 1,
      newRecord: false,

      // Target phenotype & dynamic 10-20s shift timer
      target: startPheno,
      nextShiftDur: 13 + Math.random() * 5, // 13-18s
      shiftTimer: 14,
      gateHandover: false,
      gateHandoverTimer: 0,
      gateFlash: 0,
      phenoCardPulse: 0,

      // Live flow & frequency telemetry
      flowPxPerSec: 135,
      flowUlPerMin: 18.0,
      peakFlowUl: 18.0,
      reynolds: 0.04,
      eps: 0,
      peakEps: 0,
      eventTimestamps: [],

      // Hydrodynamic sort jet physics
      jetHeld: false,
      jetActiveTimer: 0,
      jetHoldElapsed: 0,
      jetCooldown: 0,
      jetPressure: 0, // smoothed 0..1 pressure for fluid force & streamline bend
      jetWaveRipples: [],

      // Entities & feedback
      cells: [],
      nextCellId: 1,
      spawnTimer: 0.55,
      clusterRemaining: 0,
      clusterGap: 0.42,
      popups: [],
      particles: [],
      plotPoints: [],
      toast: null,
      streakBanner: null,
      streakConfetti: [],
      screenShake: 0,
      sortTubeGlow: 0,
      sortTubeGlowColor: '#10b981',
      wasteFlash: 0,
      laserFlash: 0,
      noteIndex: Math.floor(Math.random() * SCIENCE_NOTES.length)
    };
  }

  state = createInitialState('TITLE');

  // Populate live flowing attract cells on the Title screen
  function initAttractCells() {
    attractCells = [];
    for (var i = 0; i < 6; i++) {
      var isT = i % 2 === 0;
      attractCells.push({
        x: 60 + i * 155,
        y: CH_MID - 6 + (Math.random() - 0.5) * 18,
        vx: 120,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        r: 18,
        pheno: isT ? state.target : generateDistractor(state.target, 40),
        isTarget: isT
      });
    }
  }
  initAttractCells();

  // --------------------------------------------------------------------------
  // Cell Spawning (Continuous Escalation: Singles -> Pairs -> Clusters)
  // --------------------------------------------------------------------------
  function spawnCell() {
    var runtime = state.runtime;
    var kind = 'NORMAL';
    var pheno = null;
    var isTarget = false;

    // Rare special events (~33% sooner)
    if (runtime > 12 && Math.random() < 0.048) {
      kind = 'CAL_BEAD';
      isTarget = true; // should be sorted for QC boost!
      pheno = { shape: 0, color: 0, interior: 0 };
    } else if (runtime > 22 && Math.random() < 0.058) {
      kind = 'DOUBLET';
      isTarget = false; // doublets must be rejected to WASTE!
      pheno = Math.random() < 0.6 ? { shape: state.target.shape, color: state.target.color, interior: state.target.interior } : generateDistractor(state.target, runtime);
    } else {
      // ~38% target probability so action stays crisp and rewarding
      isTarget = Math.random() < 0.39;
      pheno = isTarget
        ? { shape: state.target.shape, color: state.target.color, interior: state.target.interior }
        : generateDistractor(state.target, runtime);
    }

    // Slight natural lateral variation around focused centerline (above separatrix y=370)
    var spawnY = 342 + (Math.random() - 0.5) * 26;
    var cell = {
      id: state.nextCellId++,
      kind: kind,
      pheno: pheno,
      pheno2: kind === 'DOUBLET' ? generateDistractor(state.target, runtime) : null,
      isTarget: isTarget,
      x: -28,
      y: spawnY,
      vx: state.flowPxPerSec,
      vy: 0,
      r: kind === 'CAL_BEAD' ? 14 : (kind === 'DOUBLET' ? 16 : 18),
      angle: (Math.random() - 0.5) * 0.9,
      omega: (Math.random() - 0.5) * 0.6,
      pulsed: false,
      scanned: false,
      scanFlash: 0,
      confidence: isTarget ? (0.91 + Math.random() * 0.08) : (0.04 + Math.random() * 0.44),
      branch: null, // decided once past apex
      scored: false,
      scoreOutcome: null
    };

    // Near-miss distractors get intriguing machine-vision confidence scores!
    if (kind === 'NORMAL' && !isTarget) {
      var matches = (pheno.shape === state.target.shape ? 1 : 0) +
                    (pheno.color === state.target.color ? 1 : 0) +
                    (pheno.interior === state.target.interior ? 1 : 0);
      if (matches === 2) cell.confidence = 0.46 + Math.random() * 0.22;
      else if (matches === 1) cell.confidence = 0.18 + Math.random() * 0.22;
      else cell.confidence = 0.02 + Math.random() * 0.12;
    }

    state.cells.push(cell);
  }

  function scheduleNextSpawn() {
    // 1.5x accelerated pacing so high-throughput clusters arrive ~33% sooner (~60-80s instead of 90-120s)
    var pace = state.runtime * 1.5;
    if (state.clusterRemaining > 0) {
      state.clusterRemaining--;
      state.spawnTimer = state.clusterGap * (0.88 + Math.random() * 0.24);
      return;
    }

    // Decide whether next arrival is a single cell or a higher-frequency cluster
    var clusterProb = pace < 12 ? 0 : Math.min(0.75, (pace - 12) / 96);
    var baseInterval = Math.max(0.46, 1.72 - pace * 0.0118);

    if (Math.random() < clusterProb) {
      var maxCluster = pace < 38 ? 2 : (pace < 82 ? 3 : 4);
      var clusterSize = 2 + Math.floor(Math.random() * (maxCluster - 1));
      state.clusterRemaining = clusterSize - 1;
      // Tighter inter-cell cluster spacing as speed rises, while keeping enough room to physically separate cells!
      var minSpatialGap = Math.max(72, 104 - pace * 0.19);
      state.clusterGap = Math.max(0.25, minSpatialGap / state.flowPxPerSec);
      // Slight breather before a cluster starts
      state.spawnTimer = baseInterval * (0.92 + Math.random() * 0.34);
    } else {
      state.spawnTimer = baseInterval * (0.76 + Math.random() * 0.40);
    }
  }

  // --------------------------------------------------------------------------
  // Sort Pulse Actuation (Tactile Hydrodynamic Jet)
  // --------------------------------------------------------------------------
  function triggerSortPulse() {
    ensureAudio();
    if (state.mode === 'TITLE' || state.mode === 'GAMEOVER') {
      startNewRun();
      return;
    }
    if (state.mode !== 'PLAYING') return;
    if (state.jetCooldown > 0) return;

    state.jetHeld = true;
    state.jetActiveTimer = 0.145; // guaranteed crisp single-cell pulse duration
    state.jetHoldElapsed = 0;
    state.jetCooldown = 0.11;
    SFX.pulseJet();

    // Spawn expanding hydrodynamic pressure ripple from top nozzle
    state.jetWaveRipples.push({
      x: JET_X,
      y: CH_TOP + 2,
      r: 8,
      maxR: 126,
      alpha: 0.72
    });
  }

  function releaseSortPulse() {
    state.jetHeld = false;
  }

  function startNewRun() {
    ensureAudio();
    state = createInitialState('PLAYING');
    state.toast = { text: 'SORT ACTIVE — MATCH THE IMAGE PHENOTYPE', color: '#0369a1', timer: 2.6 };
    updateToolbarButtons();
  }

  function spawnPopup(x, y, text, color) {
    state.popups.push({ x: x, y: y, vy: -28, text: text, color: color, life: 1.05, maxLife: 1.05 });
  }

  function spawnParticles(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var spd = 25 + Math.random() * 75;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 2.5,
        color: color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  function triggerStreakCelebration(streak) {
    var cfg = STREAK_MILESTONES[streak];
    if (!cfg && streak > 10 && streak % 5 === 0) {
      cfg = {
        tier: 5,
        title: 'UNSTOPPABLE LAMINAR!',
        sub: streak + 'x PURE CELL LEGEND',
        primary: '#d97706',
        accent: '#06b6d4',
        dur: 2.4,
        shake: 12.0,
        confetti: 95
      };
    }
    if (!cfg) return;

    state.streakBanner = {
      tier: cfg.tier,
      title: cfg.title,
      sub: cfg.sub,
      primary: cfg.primary,
      accent: cfg.accent,
      age: 0,
      dur: cfg.dur,
      seed: Math.random() * 100
    };
    if (cfg.shake > 0) {
      state.screenShake = Math.max(state.screenShake, cfg.shake);
    }

    // Burst chaotic arcade confetti shards & fluorescence sparks from upper-center marquee
    var palette = ['#06b6d4', '#10b981', '#ec4899', '#f59e0b', '#8b5cf6', '#38f2ff', '#facc15'];
    var ox = 390, oy = 204;
    for (var i = 0; i < cfg.confetti; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 95 + Math.random() * (220 + cfg.tier * 55);
      state.streakConfetti.push({
        x: ox + (Math.random() - 0.5) * 140,
        y: oy + (Math.random() - 0.5) * 34,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        w: 4 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 16,
        color: palette[i % palette.length],
        shape: i % 4 === 0 ? 'star' : (i % 3 === 0 ? 'ring' : 'rect'),
        life: 0.75 + Math.random() * (0.65 + cfg.tier * 0.14),
        maxLife: 1.5 + cfg.tier * 0.14
      });
    }

    SFX.streakTier(cfg.tier);
  }

  function recordPlotPoint(outcome, cell) {
    // Map outcome into a realistic cytometry 2D gate cluster (0..1, 0..1)
    var gx, gy, col;
    if (outcome === 'TP' || outcome === 'CAL') {
      gx = 0.66 + (Math.random() - 0.5) * 0.22;
      gy = 0.68 + (Math.random() - 0.5) * 0.22;
      col = outcome === 'CAL' ? '#06b6d4' : '#10b981';
    } else if (outcome === 'FN') {
      gx = 0.64 + (Math.random() - 0.5) * 0.24;
      gy = 0.66 + (Math.random() - 0.5) * 0.24;
      col = '#f59e0b';
    } else if (outcome === 'FP') {
      gx = 0.30 + Math.random() * 0.30;
      gy = 0.24 + Math.random() * 0.34;
      col = '#ec4899';
    } else {
      gx = 0.14 + Math.random() * 0.42;
      gy = 0.14 + Math.random() * 0.46;
      col = '#94a3b8';
    }
    state.plotPoints.push({ x: gx, y: gy, color: col, fresh: 1.0 });
    if (state.plotPoints.length > 220) state.plotPoints.shift();
  }

  function evaluateCellAtFork(cell) {
    cell.scored = true;
    var wentToSort = cell.branch === 'SORT';

    if (cell.kind === 'CAL_BEAD') {
      if (wentToSort) {
        state.calBeadsSorted++;
        state.score += 250;
        state.qcEff = Math.min(100, state.qcEff + 5);
        state.sortTubeGlow = 1.0;
        state.sortTubeGlowColor = '#06b6d4';
        SFX.calBead();
        spawnPopup(SCORE_LINE_X + 18, cell.y - 16, '+250 QC CAL +5%', '#0284c7');
        spawnParticles(cell.x, cell.y, '#06b6d4', 12);
        recordPlotPoint('CAL', cell);
      } else {
        spawnPopup(SCORE_LINE_X + 18, cell.y - 14, 'CAL BEAD PASSED', '#64748b');
      }
      return;
    }

    if (wentToSort && cell.isTarget) {
      // TRUE POSITIVE!
      state.tp++;
      state.streak++;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;
      var mult = state.streak >= 10 ? 3 : (state.streak >= 5 ? 2 : (state.streak >= 3 ? 1.5 : 1));
      var pts = Math.round(100 * mult);
      state.score += pts;
      state.qcEff = Math.min(100, state.qcEff + 2.4);
      state.sortTubeGlow = 1.0;
      state.sortTubeGlowColor = '#10b981';
      cell.scoreOutcome = 'TP';
      SFX.sortHit(state.streak);
      triggerStreakCelebration(state.streak);
      spawnPopup(SCORE_LINE_X + 12, cell.y - 18, '+' + pts + (mult > 1 ? ' x' + mult : ''), '#059669');
      spawnParticles(cell.x, cell.y, '#10b981', 10);
      recordPlotPoint('TP', cell);
    } else if (wentToSort && !cell.isTarget) {
      // FALSE POSITIVE (Contamination!)
      state.fp++;
      state.streak = 0;
      state.qcEff = Math.max(0, state.qcEff - 11.5);
      state.sortTubeGlow = 1.0;
      state.sortTubeGlowColor = '#ec4899';
      cell.scoreOutcome = 'FP';
      SFX.falsePos();
      var fpText = cell.kind === 'DOUBLET' ? 'DOUBLET CONTAM!' : 'WRONG CELL!';
      spawnPopup(SCORE_LINE_X + 16, cell.y - 18, fpText, '#be185d');
      spawnParticles(cell.x, cell.y, '#ec4899', 10);
      recordPlotPoint('FP', cell);
    } else if (!wentToSort && cell.isTarget) {
      // FALSE NEGATIVE (Missed Target!)
      state.fn++;
      state.streak = 0;
      state.qcEff = Math.max(0, state.qcEff - 8.5);
      state.wasteFlash = 0.85;
      cell.scoreOutcome = 'FN';
      SFX.missedTarget();
      spawnPopup(SCORE_LINE_X + 10, cell.y - 16, 'MISSED TARGET', '#d97706');
      recordPlotPoint('FN', cell);
    } else {
      // TRUE NEGATIVE (Cleanly rejected to waste)
      state.tn++;
      cell.scoreOutcome = 'TN';
      recordPlotPoint('TN', cell);
    }

    // Check QC Failure condition after 5 startup calibration events
    var qcEvents = state.tp + state.fp + state.fn;
    if (qcEvents >= state.graceEvents && state.qcEff < state.qcFloor) {
      triggerGameOver();
    }
  }

  function triggerGameOver() {
    state.mode = 'GAMEOVER';
    SFX.qcFail();
    if (state.score > highScore) {
      highScore = state.score;
      state.newRecord = true;
      try { localStorage.setItem(KEY_HI_SCORE, String(highScore)); } catch (e) { /* ignore */ }
    }
    if (state.runtime > bestTime) {
      bestTime = state.runtime;
      try { localStorage.setItem(KEY_BEST_TIME, bestTime.toFixed(1)); } catch (e) { /* ignore */ }
    }
    if (state.tp > bestSorted) {
      bestSorted = state.tp;
      try { localStorage.setItem(KEY_BEST_SORTED, String(bestSorted)); } catch (e) { /* ignore */ }
    }
    updateToolbarButtons();
  }

  // --------------------------------------------------------------------------
  // Physics & Simulation Update Loop
  // --------------------------------------------------------------------------
  function updateTracers(dt, flowSpeed, jetPress) {
    for (var i = 0; i < tracers.length; i++) {
      var tr = tracers[i];
      var eta = tr.lane;
      var u = flowSpeed * (1.06 - 0.34 * eta * eta);
      tr.x += u * dt;

      if (tr.x < FORK_START_X) {
        tr.branch = null;
        var baseY = CH_MID + eta * 46;
        var jetPull = Math.exp(-Math.pow((tr.x - JET_X) / 56, 2)) * jetPress * 38;
        tr.y = baseY + jetPull;
      } else {
        if (!tr.branch) {
          tr.branch = tr.y >= APEX_Y ? 'SORT' : 'WASTE';
        }
        var targetY = tr.branch === 'SORT'
          ? getSortCenterY(tr.x) + eta * 22
          : getWasteCenterY(tr.x) + eta * 20;
        tr.y += (targetY - tr.y) * Math.min(1, dt * 8);
      }

      if (tr.x > W + 24) {
        tr.x = -20 - Math.random() * 30;
        tr.lane = -0.78 + Math.random() * 1.56;
        tr.y = CH_MID + tr.lane * 46;
        tr.branch = null;
      }
    }
  }

  function update(dt) {
    state.time += dt;

    if (state.mode === 'TITLE') {
      // Gentle attract animation
      var demoJet = 0;
      for (var ai = 0; ai < attractCells.length; ai++) {
        var ac = attractCells[ai];
        if (ac.isTarget && ac.x > JET_X - 38 && ac.x < JET_X + 34) {
          demoJet = Math.max(demoJet, Math.sin(((ac.x - (JET_X - 38)) / 72) * Math.PI));
        }
      }
      state.jetPressure += (demoJet - state.jetPressure) * Math.min(1, dt * 16);
      updateTracers(dt, 130, state.jetPressure);

      for (var i = 0; i < attractCells.length; i++) {
        var c = attractCells[i];
        c.x += 128 * dt;
        c.angle += 0.45 * dt;
        if (c.x > JET_X - 42 && c.x < APEX_X && c.isTarget) {
          c.vy += (210 - c.vy) * Math.min(1, dt * 10);
        }
        if (c.x >= FORK_START_X) {
          var tgtY = c.isTarget ? getSortCenterY(c.x) : getWasteCenterY(c.x);
          c.vy += ((tgtY - c.y) * 5.2 - c.vy) * Math.min(1, dt * 9);
        } else {
          c.vy *= Math.max(0, 1 - dt * 5);
        }
        c.y += c.vy * dt;
        if (c.x > W + 40) {
          c.x = -35;
          c.y = 342 + (Math.random() - 0.5) * 20;
          c.vy = 0;
        }
      }
      return;
    }

    if (state.mode !== 'PLAYING') return;

    state.runtime += dt;

    // Continuous smooth flow speed escalation (~33% sooner via 1.5x pacing!)
    // Reaches former 90-120s flow intensity around 60-80s
    var pace = state.runtime * 1.5;
    state.flowPxPerSec = 135 + 225 * (1 - Math.exp(-pace / 112)) + pace * 0.38;
    state.flowUlPerMin = 18.0 + (state.flowPxPerSec - 135) * 0.52;
    if (state.flowUlPerMin > state.peakFlowUl) state.peakFlowUl = state.flowUlPerMin;
    state.reynolds = 0.042 + (state.flowUlPerMin - 18) * 0.0031;

    // Rolling 5-second Events Per Second (EPS) calculation
    var cutoff = state.runtime - 5.0;
    while (state.eventTimestamps.length > 0 && state.eventTimestamps[0] < cutoff) {
      state.eventTimestamps.shift();
    }
    var windowDenom = Math.min(5.0, Math.max(1.2, state.runtime));
    var instantEps = state.eventTimestamps.length / windowDenom;
    state.eps += (instantEps - state.eps) * Math.min(1, dt * 4.5);
    if (state.eps > state.peakEps) state.peakEps = state.eps;

    // Dynamic Target Phenotype Shift (every 10-20s)
    if (!state.gateHandover) {
      state.shiftTimer -= dt;
      if (state.shiftTimer <= 0) {
        state.gateHandover = true;
        state.gateHandoverTimer = 1.65;
        state.clusterRemaining = 0;
      }
    } else {
      state.gateHandoverTimer -= dt;
      // Check if upstream cells have cleared the fork so the shift is 100% fair
      var anyUpstream = false;
      for (var u = 0; u < state.cells.length; u++) {
        if (state.cells[u].x < APEX_X + 20) {
          anyUpstream = true;
          break;
        }
      }
      if (!anyUpstream || state.gateHandoverTimer <= 0) {
        state.gateHandover = false;
        state.target = randomPhenotype(state.target);
        state.gatesMastered++;
        state.nextShiftDur = 11 + Math.random() * 8; // 11-19s (strictly in 10-20s window)
        state.shiftTimer = state.nextShiftDur;
        state.gateFlash = 1.0;
        state.phenoCardPulse = 1.0;
        state.spawnTimer = 0.45;
        SFX.gateShift();
        var tLabel = SHAPES[state.target.shape].label + ' ' + COLORS[state.target.color].label + ' ' + INTERIORS[state.target.interior].label;
        state.toast = { text: 'NEW TARGET PHENOTYPE: ' + tLabel, color: '#0284c7', timer: 2.6 };
      }
    }

    // Spawning cells (paused briefly during ~1s gate handover so mid-channel cells aren't invalidated)
    if (!state.gateHandover) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnCell();
        scheduleNextSpawn();
      }
    }

    // Hydrodynamic Sort Jet pressure curve (rise + hold cap + viscous decay)
    if (state.jetCooldown > 0) state.jetCooldown = Math.max(0, state.jetCooldown - dt);
    if (state.jetActiveTimer > 0) state.jetActiveTimer = Math.max(0, state.jetActiveTimer - dt);

    var jetCommand = 0;
    if (state.jetActiveTimer > 0) {
      jetCommand = 1.0;
    } else if (state.jetHeld && state.jetHoldElapsed < 0.11) {
      state.jetHoldElapsed += dt;
      jetCommand = 0.85;
    }

    // Fast piezo actuation rise, smooth viscous fluid decay
    var pressureRate = jetCommand > state.jetPressure ? 34 : 13;
    state.jetPressure += (jetCommand - state.jetPressure) * Math.min(1, dt * pressureRate);

    // Update fluid tracers
    updateTracers(dt, state.flowPxPerSec, state.jetPressure);

    // Update Jet Wave Ripples
    for (var rw = state.jetWaveRipples.length - 1; rw >= 0; rw--) {
      var rip = state.jetWaveRipples[rw];
      rip.r += 340 * dt;
      rip.y += 140 * dt;
      rip.alpha -= 2.4 * dt;
      if (rip.alpha <= 0 || rip.r > rip.maxR) {
        state.jetWaveRipples.splice(rw, 1);
      }
    }

    // Update Cells with Authentic Laminar Flow, Shear Rotation, Stokes Drag & Separatrix Deflection
    var dragRate = 10.5;
    for (var ci = state.cells.length - 1; ci >= 0; ci--) {
      var cell = state.cells[ci];

      // Parabolic Poiseuille horizontal flow speed
      var eta = Math.max(-1, Math.min(1, (cell.y - CH_MID) / CH_HALF));
      var uFluid = state.flowPxPerSec * (1.06 - 0.32 * eta * eta);

      // Gentle shear-induced rotation (omega proportional to radial offset from centerline)
      var shearOmega = ((cell.y - CH_MID) / CH_HALF) * (state.flowPxPerSec / 140) * 1.1;
      cell.angle += (cell.omega * 0.4 + shearOmega) * dt;

      // Optical Interrogation Laser scan trigger
      if (!cell.scanned && cell.x >= LASER_X - 8) {
        cell.scanned = true;
        cell.scanFlash = 1.0;
        state.laserFlash = 0.65;
        state.eventTimestamps.push(state.runtime);
      }
      if (cell.scanFlash > 0) cell.scanFlash = Math.max(0, cell.scanFlash - dt * 1.4);

      // Vertical fluid velocity field vFluid(x, y)
      var vFluid = 0;

      if (cell.x < FORK_START_X) {
        // Upstream hydrodynamic focusing keeps undisturbed cells near y = 344 (Waste streamline)
        if (!cell.pulsed) {
          vFluid = (344 - cell.y) * 1.85;
        } else {
          // Once deflected downward, laminar inertia keeps it gliding lower toward the Sort branch
          vFluid = (392 - cell.y) * 1.25;
        }
      } else {
        // Inside bifurcation fork: fluid splits smoothly across the separatrix at y = APEX_Y (370)
        if (!cell.branch && cell.x >= APEX_X - 6) {
          cell.branch = cell.y >= APEX_Y ? 'SORT' : 'WASTE';
        }
        var targetBranch = cell.branch || (cell.y >= APEX_Y ? 'SORT' : 'WASTE');
        var branchMid = targetBranch === 'SORT' ? getSortCenterY(cell.x) : getWasteCenterY(cell.x);
        // Stronger streamline pull after entering the branch
        var pullGain = cell.x >= APEX_X ? 5.8 : 3.2;
        vFluid = (branchMid - cell.y) * pullGain;
      }

      // Hydrodynamic Sort Jet impulse around JET_X (538)
      var dxJet = cell.x - JET_X;
      var jetProfile = Math.exp(-(dxJet * dxJet) / (2 * 48 * 48));
      if (state.jetPressure > 0.04 && jetProfile > 0.12 && cell.x < APEX_X + 6) {
        // Scales slightly with flow speed so high-speed cells still deflect cleanly when timed well!
        var jetStrength = 340 + (state.flowPxPerSec - 125) * 1.35;
        vFluid += state.jetPressure * jetStrength * jetProfile;
        if (state.jetPressure * jetProfile > 0.25) {
          cell.pulsed = true;
        }
      }

      // Stokes viscous drag velocity integration
      cell.vx += (uFluid - cell.vx) * Math.min(1, dragRate * dt);
      cell.vy += (vFluid - cell.vy) * Math.min(1, dragRate * dt);

      cell.x += cell.vx * dt;
      cell.y += cell.vy * dt;

      // Subtle splitter-wedge grazing physics near the fork apex (APEX_X, APEX_Y)
      if (cell.x > APEX_X - 18 && cell.x < APEX_X + 18) {
        var dyApex = cell.y - APEX_Y;
        if (Math.abs(dyApex) < cell.r * 0.72) {
          var pushDir = dyApex >= 0 ? 1 : -1;
          cell.y = APEX_Y + pushDir * cell.r * 0.72;
          cell.vy += pushDir * 65 * dt;
          cell.omega += pushDir * 2.5 * dt;
        }
      }

      // Soft channel wall confinement so cells never clip outside glass walls
      var bounds = getChannelBounds(cell.x, cell.branch || (cell.y >= APEX_Y ? 'SORT' : 'WASTE'));
      var pad = cell.r + 3;
      if (cell.y < bounds.top + pad) {
        cell.y = bounds.top + pad;
        if (cell.vy < 0) cell.vy *= -0.15;
      }
      if (cell.y > bounds.bot - pad) {
        cell.y = bounds.bot - pad;
        if (cell.vy > 0) cell.vy *= -0.15;
      }

      // Score once cell commits down either outlet
      if (!cell.scored && cell.x >= SCORE_LINE_X) {
        if (!cell.branch) cell.branch = cell.y >= APEX_Y ? 'SORT' : 'WASTE';
        evaluateCellAtFork(cell);
      }

      // Remove once exited right side
      if (cell.x > W + 45) {
        state.cells.splice(ci, 1);
      }
    }

    // Update UI feedback timers & particles
    if (state.gateFlash > 0) state.gateFlash = Math.max(0, state.gateFlash - dt * 1.4);
    if (state.phenoCardPulse > 0) state.phenoCardPulse = Math.max(0, state.phenoCardPulse - dt * 1.1);
    if (state.sortTubeGlow > 0) state.sortTubeGlow = Math.max(0, state.sortTubeGlow - dt * 1.8);
    if (state.wasteFlash > 0) state.wasteFlash = Math.max(0, state.wasteFlash - dt * 1.8);
    if (state.laserFlash > 0) state.laserFlash = Math.max(0, state.laserFlash - dt * 3.2);

    if (state.toast) {
      state.toast.timer -= dt;
      if (state.toast.timer <= 0) state.toast = null;
    }

    if (state.screenShake > 0) {
      state.screenShake = Math.max(0, state.screenShake - dt * 28);
    }

    if (state.streakBanner) {
      state.streakBanner.age += dt;
      if (state.streakBanner.age >= state.streakBanner.dur) {
        state.streakBanner = null;
      }
    }

    for (var sc = state.streakConfetti.length - 1; sc >= 0; sc--) {
      var cf = state.streakConfetti[sc];
      cf.vy += 260 * dt;
      cf.vx *= Math.max(0, 1 - dt * 1.4);
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.vrot * dt;
      cf.life -= dt;
      if (cf.life <= 0) state.streakConfetti.splice(sc, 1);
    }

    for (var pi = state.popups.length - 1; pi >= 0; pi--) {
      var pop = state.popups[pi];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(pi, 1);
    }

    for (var pt = state.particles.length - 1; pt >= 0; pt--) {
      var part = state.particles[pt];
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vx *= Math.max(0, 1 - dt * 3.5);
      part.vy *= Math.max(0, 1 - dt * 3.5);
      part.life -= dt;
      if (part.life <= 0) state.particles.splice(pt, 1);
    }

    for (var pp = 0; pp < state.plotPoints.length; pp++) {
      if (state.plotPoints[pp].fresh > 0) {
        state.plotPoints[pp].fresh = Math.max(0, state.plotPoints[pp].fresh - dt * 2.0);
      }
    }
  }

  // --------------------------------------------------------------------------
  // High-DPI Smooth Cell Phenotype Renderer
  // --------------------------------------------------------------------------
  function drawCellShapePath(shapeId, r) {
    ctx.beginPath();
    if (shapeId === 'ROUND') {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (shapeId === 'OVAL') {
      ctx.ellipse(0, 0, r * 1.38, r * 0.78, 0, 0, Math.PI * 2);
    } else if (shapeId === 'LOBED') {
      // Distinct mitotic figure-8 / bilobed cell silhouette
      var off = r * 0.46;
      var lr = r * 0.72;
      ctx.moveTo(0, -r * 0.42);
      ctx.bezierCurveTo(off * 0.7, -lr * 1.25, off + lr, -lr * 0.95, off + lr, 0);
      ctx.bezierCurveTo(off + lr, lr * 0.95, off * 0.7, lr * 1.25, 0, r * 0.42);
      ctx.bezierCurveTo(-off * 0.7, lr * 1.25, -(off + lr), lr * 0.95, -(off + lr), 0);
      ctx.bezierCurveTo(-(off + lr), -lr * 0.95, -off * 0.7, -lr * 1.25, 0, -r * 0.42);
      ctx.closePath();
    } else if (shapeId === 'STAR') {
      // Crisp 6-pointed stellate / dendritic cell
      var pts = 12;
      for (var i = 0; i < pts; i++) {
        var a = (i * Math.PI * 2) / pts;
        var rad = i % 2 === 0 ? r * 1.24 : r * 0.64;
        var px = Math.cos(a) * rad;
        var py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  function drawSinglePhenoCell(x, y, r, pheno, angle, modeName) {
    var colDef = COLORS[pheno.color];
    var shapeId = SHAPES[pheno.shape].id;
    var innerId = INTERIORS[pheno.interior].id;

    var isDark = modeName === 'FLUOR';
    var isPhase = modeName === 'PHASE';

    var strokeCol = isDark ? colDef.bright : colDef.stroke;
    var fillBase = isDark ? colDef.bright : colDef.fill;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Subtle optical glow / phase-contrast halo
    if (isDark) {
      ctx.shadowColor = colDef.bright;
      ctx.shadowBlur = r * 0.65;
    } else if (isPhase) {
      ctx.save();
      drawCellShapePath(shapeId, r * 1.08);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
    }

    // Translucent cytoplasm body
    drawCellShapePath(shapeId, r);
    var grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.25);
    if (isDark) {
      grad.addColorStop(0, fillBase + '55');
      grad.addColorStop(1, fillBase + '1c');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
      grad.addColorStop(0.55, fillBase + '36');
      grad.addColorStop(1, fillBase + '52');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp outer cell membrane
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = isPhase ? '#334155' : strokeCol;
    ctx.lineWidth = Math.max(2, r * 0.125);
    ctx.stroke();

    // Specular glass highlight arc on light mode
    if (!isDark) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.22, r * 0.45, Math.PI * 1.05, Math.PI * 1.6);
      ctx.stroke();
    }

    // Subcellular Interior Structure
    var innerCol = isDark ? colDef.bright : strokeCol;
    ctx.fillStyle = innerCol;
    ctx.strokeStyle = innerCol;

    if (innerId === 'CORE') {
      // Dense glowing central nucleus
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#ffffff' : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(-r * 0.12, -r * 0.12, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (innerId === 'DUAL') {
      // Twin distinct mitotic nuclei
      var sep = shapeId === 'LOBED' ? r * 0.48 : (shapeId === 'OVAL' ? r * 0.46 : r * 0.36);
      var nr = r * 0.24;
      ctx.beginPath();
      ctx.arc(-sep, 0, nr, 0, Math.PI * 2);
      ctx.arc(sep, 0, nr, 0, Math.PI * 2);
      ctx.fill();
      // Subtle bright centers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(-sep - nr * 0.2, -nr * 0.2, nr * 0.3, 0, Math.PI * 2);
      ctx.arc(sep - nr * 0.2, -nr * 0.2, nr * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (innerId === 'DOTS') {
      // Punctate fluorescent vesicles / granules
      var dots = [
        [-0.42, -0.18], [0.36, -0.24], [0.02, 0.04],
        [-0.24, 0.32], [0.40, 0.24], [-0.04, -0.38]
      ];
      var dr = Math.max(2.1, r * 0.13);
      for (var d = 0; d < dots.length; d++) {
        ctx.beginPath();
        ctx.arc(dots[d][0] * r, dots[d][1] * r, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (innerId === 'RING') {
      // Hollow cortical ring / vacuole
      ctx.lineWidth = Math.max(2.4, r * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
      ctx.stroke();
      // Clear inner center contrast
      ctx.fillStyle = isDark ? 'rgba(6, 12, 22, 0.85)' : 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCellEntity(cell, modeName) {
    if (cell.kind === 'CAL_BEAD') {
      // Shimmering iridescent 10 um QC Calibration Bead
      ctx.save();
      ctx.translate(cell.x, cell.y);
      ctx.rotate(state.time * 2.2);
      var grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, cell.r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(0.8, '#a855f7');
      grad.addColorStop(1, '#10b981');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, cell.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Tiny calibration crosshair
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
      ctx.moveTo(0, -6); ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = modeName === 'FLUOR' ? '#38bdf8' : '#0369a1';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('10um CAL', cell.x, cell.y - cell.r - 6);
      return;
    }

    if (cell.kind === 'DOUBLET') {
      // Two fused clumped cells (cytometry doublet!)
      var dx = Math.cos(cell.angle) * 10;
      var dy = Math.sin(cell.angle) * 10;
      drawSinglePhenoCell(cell.x - dx, cell.y - dy, 13, cell.pheno, cell.angle, modeName);
      drawSinglePhenoCell(cell.x + dx, cell.y + dy, 13, cell.pheno2, cell.angle + 0.7, modeName);
      // Red/amber doublet warning badge once near laser
      if (cell.x > LASER_X - 90) {
        ctx.fillStyle = '#be185d';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DOUBLET!', cell.x, cell.y - 24);
      }
      return;
    }

    drawSinglePhenoCell(cell.x, cell.y, cell.r, cell.pheno, cell.angle, modeName);

    // Optional Machine-Vision ROI Bounding Box Overlay when cell crosses Laser
    if (cvOverlay && cell.scanned && cell.scanFlash > 0.05) {
      var boxR = cell.r + 7;
      var confCol = cell.confidence >= 0.75 ? '#059669' : (cell.confidence >= 0.45 ? '#d97706' : '#64748b');
      if (modeName === 'FLUOR') {
        confCol = cell.confidence >= 0.75 ? '#34d399' : (cell.confidence >= 0.45 ? '#fbbf24' : '#94a3b8');
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, cell.scanFlash * 1.4);
      ctx.strokeStyle = confCol;
      ctx.lineWidth = 1.5;

      // Corner brackets
      var x0 = cell.x - boxR, y0 = cell.y - boxR, bw = boxR * 2, bl = 7;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + bl); ctx.lineTo(x0, y0); ctx.lineTo(x0 + bl, y0);
      ctx.moveTo(x0 + bw - bl, y0); ctx.lineTo(x0 + bw, y0); ctx.lineTo(x0 + bw, y0 + bl);
      ctx.moveTo(x0, y0 + bw - bl); ctx.lineTo(x0, y0 + bw); ctx.lineTo(x0 + bl, y0 + bw);
      ctx.moveTo(x0 + bw - bl, y0 + bw); ctx.lineTo(x0 + bw, y0 + bw); ctx.lineTo(x0 + bw, y0 + bw - bl);
      ctx.stroke();

      ctx.fillStyle = confCol;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('p=' + cell.confidence.toFixed(2), cell.x, y0 - 4);
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // Chip, Streamlines, HUD & Overlays Rendering
  // --------------------------------------------------------------------------
  function drawMicrofluidicChip(theme) {
    // Soft translucent glass substrate background
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Etched PDMS micro-grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    for (var gx = 30; gx < W; gx += 30) {
      ctx.beginPath(); ctx.moveTo(gx, HUD_H); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = HUD_H + 28; gy < H; gy += 30) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Channel fluid body path (main inlet + 2-way fork)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, CH_TOP);
    ctx.lineTo(FORK_START_X, CH_TOP);
    ctx.bezierCurveTo(680, CH_TOP, 770, WASTE_OUT_TOP, W, WASTE_OUT_TOP);
    ctx.lineTo(W, WASTE_OUT_BOT);
    ctx.bezierCurveTo(790, WASTE_OUT_BOT, 710, APEX_Y - 4, APEX_X, APEX_Y);
    ctx.bezierCurveTo(712, APEX_Y + 26, 785, SORT_OUT_TOP, W, SORT_OUT_TOP);
    ctx.lineTo(W, SORT_OUT_BOT);
    ctx.bezierCurveTo(760, SORT_OUT_BOT, 680, CH_BOT + 14, FORK_START_X, CH_BOT);
    ctx.lineTo(0, CH_BOT);
    ctx.closePath();

    ctx.fillStyle = theme.channelFill;
    ctx.fill();

    // Subtle glass refraction inner gradient inside the channel
    var chGrad = ctx.createLinearGradient(0, CH_TOP, 0, SORT_OUT_BOT);
    chGrad.addColorStop(0, theme.channelInner);
    chGrad.addColorStop(0.45, 'rgba(255,255,255,0)');
    chGrad.addColorStop(1, theme.channelInner);
    ctx.fillStyle = chGrad;
    ctx.fill();

    // Clip fluid features cleanly to channel interior
    ctx.clip();

    // Subtle Sort Zone highlight right under the top nozzle
    ctx.fillStyle = theme.sortZoneFill;
    ctx.fillRect(JET_X - 48, CH_TOP, 96, CH_BOT - CH_TOP);
    ctx.strokeStyle = theme.sortZoneBorder;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.25;
    ctx.strokeRect(JET_X - 48, CH_TOP + 2, 96, CH_BOT - CH_TOP - 4);
    ctx.setLineDash([]);

    // Optical Interrogation Laser Sheet
    var laserAlpha = 0.75 + state.laserFlash * 0.45;
    var lGrad = ctx.createLinearGradient(LASER_X - 20, 0, LASER_X + 20, 0);
    lGrad.addColorStop(0, 'rgba(6, 182, 212, 0)');
    lGrad.addColorStop(0.5, theme.laser);
    lGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = lGrad;
    ctx.fillRect(LASER_X - 20, CH_TOP, 40, CH_BOT - CH_TOP);

    ctx.strokeStyle = theme.laserCore;
    ctx.globalAlpha = Math.min(1, laserAlpha);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(LASER_X, CH_TOP);
    ctx.lineTo(LASER_X, CH_BOT);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Live Laminar Streamlines (visibly bend downward during sort jet pulse!)
    var jetPress = state.jetPressure;
    for (var s = -3; s <= 3; s++) {
      var baseY = CH_MID + s * 15;
      var isSep = (s === 1); // near y = 365..370 separatrix
      ctx.strokeStyle = isSep ? theme.separatrix : theme.streamline;
      ctx.lineWidth = isSep ? 1.5 : 1.1;
      if (isSep) ctx.setLineDash([5, 5]);

      ctx.beginPath();
      for (var sx = 0; sx <= W; sx += 16) {
        var yPos = baseY;
        // Jet deflection bend around JET_X
        var jetBend = Math.exp(-Math.pow((sx - JET_X) / 56, 2)) * jetPress * 38;
        if (sx <= FORK_START_X) {
          yPos = baseY + jetBend;
        } else {
          var t = smoothstep((sx - FORK_START_X) / (W - FORK_START_X));
          var branchTarget = s <= 1
            ? (WASTE_OUT_MID + (s + 0.4) * 14)
            : (SORT_OUT_MID + (s - 2.3) * 18);
          // Downstream carry of jet deflection near fork entry
          var forkJet = Math.exp(-Math.pow((sx - (JET_X + 35)) / 70, 2)) * jetPress * 34;
          yPos = baseY + (branchTarget - baseY) * t + forkJet;
        }
        if (sx === 0) ctx.moveTo(sx, yPos);
        else ctx.lineTo(sx, yPos);
      }
      ctx.stroke();
      if (isSep) ctx.setLineDash([]);
    }

    // Flowing Laminar Tracer Streaks
    ctx.strokeStyle = theme.tracer;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (var ti = 0; ti < tracers.length; ti++) {
      var tr = tracers[ti];
      ctx.beginPath();
      ctx.moveTo(tr.x - tr.len, tr.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.stroke();
    }

    // Active Hydrodynamic Sort Jet Plume from Top Nozzle
    if (jetPress > 0.03) {
      var jetGrad = ctx.createLinearGradient(JET_X, CH_TOP, JET_X, CH_BOT + 18);
      jetGrad.addColorStop(0, theme.jetColor + (0.68 * jetPress).toFixed(3) + ')');
      jetGrad.addColorStop(0.55, theme.jetColor + (0.28 * jetPress).toFixed(3) + ')');
      jetGrad.addColorStop(1, theme.jetColor + '0)');
      ctx.fillStyle = jetGrad;
      ctx.beginPath();
      ctx.moveTo(JET_X - 20, CH_TOP);
      ctx.lineTo(JET_X + 20, CH_TOP);
      ctx.lineTo(JET_X + 54, CH_BOT + 6);
      ctx.lineTo(JET_X - 36, CH_BOT + 6);
      ctx.closePath();
      ctx.fill();

      // Luminous jet core streaks
      ctx.strokeStyle = theme.jetColor + (0.75 * jetPress).toFixed(3) + ')';
      ctx.lineWidth = 2;
      for (var j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.moveTo(JET_X + j * 9, CH_TOP);
        ctx.quadraticCurveTo(JET_X + j * 14 + 8, CH_MID, JET_X + j * 20 + 20, CH_BOT);
        ctx.stroke();
      }
    }

    // Expanding Pressure Wave Ripples
    for (var rw = 0; rw < state.jetWaveRipples.length; rw++) {
      var rip = state.jetWaveRipples[rw];
      ctx.strokeStyle = theme.jetColor + Math.max(0, rip.alpha).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.r, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    // Sort Outlet Glow Flash on Score / Contamination
    if (state.sortTubeGlow > 0.02) {
      var sg = ctx.createLinearGradient(760, SORT_OUT_MID, W, SORT_OUT_MID);
      sg.addColorStop(0, 'rgba(16,185,129,0)');
      sg.addColorStop(1, state.sortTubeGlowColor + Math.round(state.sortTubeGlow * 95).toString(16).padStart(2, '0'));
      ctx.fillStyle = sg;
      ctx.fillRect(720, SORT_OUT_TOP - 15, W - 720, SORT_OUT_BOT - SORT_OUT_TOP + 30);
    }

    // Waste Outlet Amber Flash on Missed Target
    if (state.wasteFlash > 0.02) {
      var wg = ctx.createLinearGradient(760, WASTE_OUT_MID, W, WASTE_OUT_MID);
      wg.addColorStop(0, 'rgba(245,158,11,0)');
      wg.addColorStop(1, 'rgba(245, 158, 11, ' + (state.wasteFlash * 0.34).toFixed(3) + ')');
      ctx.fillStyle = wg;
      ctx.fillRect(720, WASTE_OUT_TOP - 10, W - 720, WASTE_OUT_BOT - WASTE_OUT_TOP + 20);
    }

    ctx.restore(); // end channel clip

    // Crisp Glassmorphic Channel Walls + Specular Rim
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    // Top wall left of nozzle
    ctx.moveTo(0, CH_TOP);
    ctx.lineTo(JET_X - 22, CH_TOP);
    // Top wall right of nozzle -> Waste top
    ctx.moveTo(JET_X + 22, CH_TOP);
    ctx.lineTo(FORK_START_X, CH_TOP);
    ctx.bezierCurveTo(680, CH_TOP, 770, WASTE_OUT_TOP, W, WASTE_OUT_TOP);
    // Bottom wall -> Sort bottom
    ctx.moveTo(0, CH_BOT);
    ctx.lineTo(FORK_START_X, CH_BOT);
    ctx.bezierCurveTo(680, CH_BOT + 14, 760, SORT_OUT_BOT, W, SORT_OUT_BOT);
    // Bifurcation splitter wedge
    ctx.moveTo(W, WASTE_OUT_BOT);
    ctx.bezierCurveTo(790, WASTE_OUT_BOT, 710, APEX_Y - 4, APEX_X, APEX_Y);
    ctx.bezierCurveTo(712, APEX_Y + 26, 785, SORT_OUT_TOP, W, SORT_OUT_TOP);
    ctx.stroke();

    // Hydrodynamic Actuator Nozzle Assembly on Top Wall
    var nozActive = state.jetPressure > 0.1;
    ctx.fillStyle = nozActive ? 'rgba(2, 132, 199, 0.18)' : theme.cardBg;
    roundRectPath(ctx, JET_X - 26, CH_TOP - 44, 52, 44, 7);
    ctx.fill();
    ctx.strokeStyle = nozActive ? '#0284c7' : theme.wallStroke;
    ctx.lineWidth = nozActive ? 2.4 : 2;
    ctx.stroke();

    // Nozzle indicator LED & arrow
    ctx.fillStyle = nozActive ? '#0284c7' : theme.textMuted;
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SORT JET', JET_X, CH_TOP - 28);
    ctx.beginPath();
    ctx.moveTo(JET_X - 6, CH_TOP - 18);
    ctx.lineTo(JET_X + 6, CH_TOP - 18);
    ctx.lineTo(JET_X, CH_TOP - 9);
    ctx.closePath();
    ctx.fill();

    // Optical Laser Objective Label above Laser Window
    ctx.fillStyle = theme.textMuted;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('488nm SCAN', LASER_X, CH_TOP - 12);

    // Branch Outlet Labels
    ctx.textAlign = 'right';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.wasteLabel;
    ctx.fillText('WASTE', W - 16, WASTE_OUT_MID + 4);

    ctx.fillStyle = theme.sortLabel;
    ctx.fillText('SORT [' + state.tp + ']', W - 16, SORT_OUT_MID + 4);

    // Subtle Etched Physics Stamps on PDMS Chip
    ctx.textAlign = 'left';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    var reNote = state.reynolds > 0.35 ? '  (STILL LAMINAR!)' : '';
    ctx.fillText('Re = ' + state.reynolds.toFixed(2) + reNote + '   •   CAM 10,000 FPS', 20, CH_TOP - 14);
  }

  function drawFlowAndFrequencyMeters(theme) {
    // Sleek glass telemetry card on top-left inside chip: Flow Speed (uL/min) & Frequency (Events/sec)
    var x = 18, y = 74, w = 446, h = 68;
    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, x, y, w, h, 11);
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left Half: Flow Rate (uL/min)
    var fx = x + 14;
    ctx.textAlign = 'left';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('FLOW SPEED', fx, y + 19);

    ctx.textAlign = 'right';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textAccent;
    ctx.fillText(state.flowUlPerMin.toFixed(1) + ' uL/min', fx + 196, y + 20);

    var flowRatio = Math.min(1, (state.flowUlPerMin - 10) / 135);
    ctx.fillStyle = theme.meterBg;
    roundRectPath(ctx, fx, y + 32, 196, 10, 5);
    ctx.fill();

    var fGrad = ctx.createLinearGradient(fx, 0, fx + 196, 0);
    fGrad.addColorStop(0, '#0ea5e9');
    fGrad.addColorStop(1, '#0d9488');
    ctx.fillStyle = fGrad;
    roundRectPath(ctx, fx, y + 32, Math.max(8, 196 * flowRatio), 10, 5);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('15', fx, y + 56);
    ctx.textAlign = 'right';
    ctx.fillText('145+ uL/min', fx + 196, y + 56);

    // Subtle vertical divider
    ctx.strokeStyle = theme.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 224, y + 12);
    ctx.lineTo(x + 224, y + h - 12);
    ctx.stroke();

    // Right Half: Cell Frequency (Events/sec)
    var ex = x + 238;
    ctx.textAlign = 'left';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('CELL FREQUENCY', ex, y + 19);

    ctx.textAlign = 'right';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = state.eps >= 2.2 ? '#d97706' : '#059669';
    ctx.fillText(state.eps.toFixed(1) + ' ev/s', ex + 194, y + 20);

    var epsRatio = Math.min(1, state.eps / 4.5);
    ctx.fillStyle = theme.meterBg;
    roundRectPath(ctx, ex, y + 32, 194, 10, 5);
    ctx.fill();

    var eGrad = ctx.createLinearGradient(ex, 0, ex + 194, 0);
    eGrad.addColorStop(0, '#10b981');
    eGrad.addColorStop(0.7, '#f59e0b');
    eGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = eGrad;
    roundRectPath(ctx, ex, y + 32, Math.max(6, 194 * epsRatio), 10, 5);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('0.0', ex, y + 56);
    ctx.textAlign = 'right';
    ctx.fillText('EVENTS / SEC', ex + 194, y + 56);
  }

  function drawImagePhenotypeCard(theme) {
    var b = PHENO_BOX;
    var pulse = state.phenoCardPulse;

    ctx.save();
    // Frosted Glass Card
    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 13);
    ctx.fill();

    // Glowing highlight border when target phenotype shifts!
    ctx.strokeStyle = pulse > 0.05
      ? 'rgba(2, 132, 199, ' + (0.4 + pulse * 0.6).toFixed(2) + ')'
      : theme.cardBorder;
    ctx.lineWidth = pulse > 0.05 ? 3 : 1.6;
    ctx.stroke();

    // Header row
    ctx.textAlign = 'left';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textAccent;
    ctx.fillText('IMAGE PHENOTYPE', b.x + 12, b.y + 19);

    // Shift Countdown Pill in top-right of card
    var secsLeft = Math.max(0, Math.ceil(state.shiftTimer));
    ctx.textAlign = 'right';
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = state.gateHandover ? '#0284c7' : (secsLeft <= 3 ? '#d97706' : theme.textMuted);
    ctx.fillText(state.gateHandover ? 'SHIFTING...' : ('GATE ' + secsLeft + 's'), b.x + b.w - 12, b.y + 19);

    // Microscope Specimen Window
    var vx = b.x + 12, vy = b.y + 27, vw = b.w - 24, vh = 90;
    ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? 'rgba(6, 10, 20, 0.85)' : 'rgba(238, 246, 253, 0.85)';
    roundRectPath(ctx, vx, vy, vw, vh, 8);
    ctx.fill();
    ctx.strokeStyle = theme.hudBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Microscope corner reticles
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 1.2;
    var cl = 8;
    ctx.beginPath();
    ctx.moveTo(vx + 6, vy + 6 + cl); ctx.lineTo(vx + 6, vy + 6); ctx.lineTo(vx + 6 + cl, vy + 6);
    ctx.moveTo(vx + vw - 6 - cl, vy + 6); ctx.lineTo(vx + vw - 6, vy + 6); ctx.lineTo(vx + vw - 6, vy + 6 + cl);
    ctx.moveTo(vx + 6, vy + vh - 6 - cl); ctx.lineTo(vx + 6, vy + vh - 6); ctx.lineTo(vx + 6 + cl, vy + vh - 6);
    ctx.moveTo(vx + vw - 6 - cl, vy + vh - 6); ctx.lineTo(vx + vw - 6, vy + vh - 6); ctx.lineTo(vx + vw - 6, vy + vh - 6 - cl);
    ctx.stroke();

    // 2x Magnified Live Reference Specimen
    var specScale = 1 + pulse * 0.14;
    var specAngle = Math.sin(state.time * 1.1) * 0.24;
    drawSinglePhenoCell(vx + vw / 2, vy + vh / 2 - 2, 27 * specScale, state.target, specAngle, OPTIC_MODES[opticIndex]);

    // 10 um Scale Bar
    ctx.strokeStyle = theme.textMuted;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(vx + vw - 42, vy + vh - 11);
    ctx.lineTo(vx + vw - 14, vy + vh - 11);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('10 um', vx + vw - 14, vy + vh - 15);

    // Trait Descriptor Line (Shape · Color · Interior)
    var sLbl = SHAPES[state.target.shape].label;
    var cLbl = COLORS[state.target.color].label;
    var iLbl = INTERIORS[state.target.interior].label;
    ctx.textAlign = 'center';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMain;
    ctx.fillText(sLbl + '  ·  ' + cLbl + '  ·  ' + iLbl, b.x + b.w / 2, b.y + b.h - 14);

    // Subtle Gate Timer Bar along very bottom edge of card
    var pct = state.gateHandover ? 0 : Math.max(0, Math.min(1, state.shiftTimer / state.nextShiftDur));
    ctx.fillStyle = theme.meterBg;
    ctx.fillRect(b.x + 14, b.y + b.h - 6, b.w - 28, 3);
    ctx.fillStyle = pct < 0.22 ? '#f59e0b' : '#0284c7';
    ctx.fillRect(b.x + 14, b.y + b.h - 6, (b.w - 28) * pct, 3);

    ctx.restore();
  }

  function drawLiveGatePlot(theme) {
    var b = PLOT_BOX;
    ctx.save();
    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textAccent;
    ctx.fillText('LIVE CYTOMETRY GATE', b.x + 10, b.y + 17);

    // Plot axes area
    var px = b.x + 22, py = b.y + 25, pw = b.w - 34, ph = b.h - 42;
    ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? 'rgba(6, 10, 20, 0.72)' : 'rgba(241, 247, 253, 0.85)';
    ctx.fillRect(px, py, pw, ph);

    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Dashed Target Gate Ellipse in upper-right quadrant
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
    ctx.fillStyle = 'rgba(16, 185, 129, 0.10)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.66, py + ph * 0.32, pw * 0.22, ph * 0.24, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Plotted Cell Events
    for (var i = 0; i < state.plotPoints.length; i++) {
      var pt = state.plotPoints[i];
      var dx = px + pt.x * pw;
      var dy = py + (1 - pt.y) * ph;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pt.fresh > 0 ? 1 : 0.72;
      ctx.beginPath();
      ctx.arc(dx, dy, pt.fresh > 0 ? 3.2 : 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Axis micro-labels
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('MORPHOLOGY (FSC)', px + pw / 2, b.y + b.h - 5);

    ctx.save();
    ctx.translate(b.x + 11, py + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('FL-INT', 0, 0);
    ctx.restore();

    ctx.restore();
  }

  function drawTopHUD(theme) {
    ctx.fillStyle = theme.hudBg;
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = theme.hudBorder;
    ctx.fillRect(0, HUD_H - 1.5, W, 1.5);

    // 1. Active Runtime Counter
    ctx.textAlign = 'left';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('RUNTIME', 18, 20);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMain;
    ctx.fillText(formatRuntime(state.runtime), 18, 44);

    // 2. Cells Sorted Counter
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('CELLS SORTED', 148, 20);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#059669';
    ctx.fillText(String(state.tp), 148, 44);
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('FP:' + state.fp + ' FN:' + state.fn, 198, 43);

    // 3. Score & Streak
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('SCORE', 320, 20);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMain;
    ctx.fillText(state.score.toLocaleString(), 320, 44);

    if (state.streak >= 3) {
      var mult = state.streak >= 10 ? 'x3' : (state.streak >= 5 ? 'x2' : 'x1.5');
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      roundRectPath(ctx, 412, 26, 46, 20, 6);
      ctx.fill();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#059669';
      ctx.textAlign = 'center';
      ctx.fillText(mult, 435, 40);
      ctx.textAlign = 'left';
    }

    // 4. Continuous QC Efficiency Gauge + Live Purity & Yield
    var qx = 486, qw = 212;
    var effVal = Math.round(state.qcEff);
    var effCol = effVal >= 75 ? '#059669' : (effVal >= 60 ? '#d97706' : '#dc2626');
    var purity = (state.tp + state.fp) > 0 ? Math.round((state.tp / (state.tp + state.fp)) * 100) : 100;
    var yieldPct = (state.tp + state.fn) > 0 ? Math.round((state.tp / (state.tp + state.fn)) * 100) : 100;

    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('SORT EFFICIENCY (QC)', qx, 20);
    ctx.textAlign = 'right';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = effCol;
    ctx.fillText(effVal + '%', qx + qw, 20);

    // Efficiency Bar
    ctx.fillStyle = theme.meterBg;
    roundRectPath(ctx, qx, 27, qw, 11, 5);
    ctx.fill();
    ctx.fillStyle = effCol;
    roundRectPath(ctx, qx, 27, Math.max(4, qw * (state.qcEff / 100)), 11, 5);
    ctx.fill();

    // 50% QC Floor marker line
    var floorX = qx + qw * (state.qcFloor / 100);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(floorX, 24);
    ctx.lineTo(floorX, 41);
    ctx.stroke();

    // Live Purity & Recovery readouts underneath bar
    ctx.textAlign = 'left';
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('PURITY ' + purity + '%   ·   YIELD ' + yieldPct + '%', qx, 53);

    // 5. High Score (Right)
    ctx.textAlign = 'right';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('HIGH SCORE', W - 18, 20);
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textAccent;
    ctx.fillText(Math.max(highScore, state.score).toLocaleString(), W - 18, 44);
  }

  function drawTitleOverlay(theme) {
    ctx.fillStyle = theme.overlayBg;
    ctx.fillRect(0, 0, W, H);

    // Centered Frosted Glass Title Card
    var cw = 560, ch = 356;
    var cx = (W - cw) / 2, cy = (H - ch) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, cx, cy, cw, ch, 20);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, cx, cy, cw, ch, 20);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textAccent;
    ctx.fillText('MICROFLUIDIC IMAGE-ACTIVATED CELL SORTER', W / 2, cy + 36);

    ctx.font = '800 42px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = theme.textMain;
    ctx.fillText('Laminar Drift', W / 2, cy + 84);

    ctx.font = '700 14px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = '#0284c7';
    ctx.fillText('Low Reynolds Number. High Stakes.', W / 2, cy + 110);

    // Sample Phenotype Showcase Row
    var demoY = cy + 168;
    drawSinglePhenoCell(W / 2 - 140, demoY, 21, { shape: 0, color: 0, interior: 0 }, 0, OPTIC_MODES[opticIndex]);
    drawSinglePhenoCell(W / 2 - 48, demoY, 21, { shape: 1, color: 1, interior: 2 }, -0.15, OPTIC_MODES[opticIndex]);
    drawSinglePhenoCell(W / 2 + 48, demoY, 21, { shape: 2, color: 2, interior: 1 }, 0.1, OPTIC_MODES[opticIndex]);
    drawSinglePhenoCell(W / 2 + 140, demoY, 21, { shape: 3, color: 3, interior: 3 }, 0.2, OPTIC_MODES[opticIndex]);

    ctx.font = '600 12px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('Match the upper-right Image Phenotype (Shape · Color · Interior)', W / 2, cy + 218);
    ctx.fillText('Press SPACE to pulse the sort jet into the bottom channel before the fork.', W / 2, cy + 238);

    // Start CTA Pill
    var pulseAlpha = 0.85 + Math.sin(state.time * 4) * 0.15;
    ctx.save();
    ctx.globalAlpha = pulseAlpha;
    var btnGrad = ctx.createLinearGradient(W / 2 - 145, 0, W / 2 + 145, 0);
    btnGrad.addColorStop(0, '#0284c7');
    btnGrad.addColorStop(1, '#0d9488');
    ctx.fillStyle = btnGrad;
    roundRectPath(ctx, W / 2 - 148, cy + 262, 296, 44, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Inter", -apple-system, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO START', W / 2, cy + 289);
    ctx.restore();

    if (highScore > 0) {
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = theme.textAccent;
      ctx.fillText('LAB RECORD: ' + highScore.toLocaleString() + ' PTS  ·  BEST TIME ' + formatRuntime(bestTime), W / 2, cy + 332);
    } else {
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = theme.textMuted;
      ctx.fillText('KEYS: SPACE PULSE  ·  V CV OVERLAY  ·  F OPTICS  ·  P PAUSE', W / 2, cy + 332);
    }
  }

  function drawPauseOverlay(theme) {
    ctx.fillStyle = theme.overlayBg;
    ctx.fillRect(0, HUD_H, W, H - HUD_H);

    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, W / 2 - 180, H / 2 - 64, 360, 128, 16);
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '800 28px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = theme.textMain;
    ctx.fillText('Flow Paused', W / 2, H / 2 - 8);
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText('PRESS P OR CLICK TO RESUME', W / 2, H / 2 + 28);
  }

  function drawGameOverOverlay(theme) {
    ctx.fillStyle = theme.overlayBg;
    ctx.fillRect(0, HUD_H, W, H - HUD_H);

    var cw = 600, ch = 410;
    var cx = (W - cw) / 2, cy = HUD_H + (H - HUD_H - ch) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = theme.cardBg;
    roundRectPath(ctx, cx, cy, cw, ch, 18);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = state.newRecord ? '#0284c7' : theme.cardBorder;
    ctx.lineWidth = state.newRecord ? 2.2 : 1.6;
    roundRectPath(ctx, cx, cy, cw, ch, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = state.newRecord ? '#059669' : '#be185d';
    ctx.fillText(state.newRecord ? 'NEW LAB SORTING RECORD!' : 'QC THRESHOLD BREACHED — ASSAY COMPLETE', W / 2, cy + 32);

    ctx.font = '800 30px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = theme.textMain;
    ctx.fillText('Sort Run QC Report', W / 2, cy + 68);

    // 2x3 Metric Grid inside Report
    var purity = (state.tp + state.fp) > 0 ? Math.round((state.tp / (state.tp + state.fp)) * 100) : 0;
    var yieldPct = (state.tp + state.fn) > 0 ? Math.round((state.tp / (state.tp + state.fn)) * 100) : 0;
    var metrics = [
      { label: 'FINAL SCORE', val: state.score.toLocaleString(), col: '#0284c7' },
      { label: 'ACTIVE RUNTIME', val: formatRuntime(state.runtime), col: theme.textMain },
      { label: 'CELLS SORTED', val: String(state.tp) + ' TP', col: '#059669' },
      { label: 'PURITY / YIELD', val: purity + '% / ' + yieldPct + '%', col: theme.textMain },
      { label: 'PEAK FLOW', val: state.peakFlowUl.toFixed(1) + ' uL/m', col: '#0284c7' },
      { label: 'PEAK FREQ / GATES', val: state.peakEps.toFixed(1) + ' ev/s · ' + state.gatesMastered, col: '#d97706' }
    ];

    var gx0 = cx + 28, gy0 = cy + 92, boxW = 172, boxH = 66, gapX = 14, gapY = 14;
    for (var m = 0; m < metrics.length; m++) {
      var colIdx = m % 3;
      var rowIdx = Math.floor(m / 3);
      var bx = gx0 + colIdx * (boxW + gapX);
      var by = gy0 + rowIdx * (boxH + gapY);

      ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? 'rgba(15, 23, 42, 0.7)' : 'rgba(241, 247, 253, 0.9)';
      roundRectPath(ctx, bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.strokeStyle = theme.hudBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = theme.textMuted;
      ctx.fillText(metrics[m].label, bx + boxW / 2, by + 22);

      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillStyle = metrics[m].col;
      ctx.fillText(metrics[m].val, bx + boxW / 2, by + 48);
    }

    // Breakdown line
    ctx.textAlign = 'center';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = theme.textMuted;
    ctx.fillText(
      'WRONG SORTS (FP): ' + state.fp + '   ·   MISSED (FN): ' + state.fn + '   ·   MAX STREAK: ' + state.maxStreak,
      W / 2, cy + 258
    );

    // Science Note Box
    var note = SCIENCE_NOTES[state.noteIndex % SCIENCE_NOTES.length];
    ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? 'rgba(2, 132, 199, 0.14)' : 'rgba(2, 132, 199, 0.08)';
    roundRectPath(ctx, cx + 28, cy + 276, cw - 56, 48, 10);
    ctx.fill();
    ctx.font = '500 11.5px "Inter", -apple-system, sans-serif';
    ctx.fillStyle = theme.textMain;
    // Wrap text neatly across 2 lines if long
    if (note.length > 74) {
      var split = note.lastIndexOf(' ', 74);
      ctx.fillText(note.slice(0, split), W / 2, cy + 296);
      ctx.fillText(note.slice(split + 1), W / 2, cy + 314);
    } else {
      ctx.fillText(note, W / 2, cy + 304);
    }

    // Restart Button Pill
    var btnGrad = ctx.createLinearGradient(W / 2 - 140, 0, W / 2 + 140, 0);
    btnGrad.addColorStop(0, '#0284c7');
    btnGrad.addColorStop(1, '#0d9488');
    ctx.fillStyle = btnGrad;
    roundRectPath(ctx, W / 2 - 142, cy + 342, 284, 44, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Inter", -apple-system, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO SORT AGAIN', W / 2, cy + 369);
  }

  function drawStreakOverlay(theme) {
    // Render flying arcade confetti shards first
    for (var i = 0; i < state.streakConfetti.length; i++) {
      var cf = state.streakConfetti[i];
      var a = Math.max(0, Math.min(1, cf.life / 0.45));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color;
      ctx.strokeStyle = cf.color;
      if (cf.shape === 'ring') {
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, cf.w * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      } else if (cf.shape === 'star') {
        ctx.beginPath();
        ctx.moveTo(-cf.w * 0.55, 0); ctx.lineTo(cf.w * 0.55, 0);
        ctx.moveTo(0, -cf.w * 0.55); ctx.lineTo(0, cf.w * 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
      }
      ctx.restore();
    }

    var b = state.streakBanner;
    if (!b) return;

    var t = b.age;
    var remain = b.dur - t;
    var alpha = remain < 0.35 ? Math.max(0, remain / 0.35) : 1;
    var tier = b.tier;

    // Elastic arcade slam-in scale + frantic vibration on higher tiers
    var slam = t < 0.16
      ? (2.15 - (t / 0.16) * 1.25)
      : (t < 0.28 ? (0.90 + ((t - 0.16) / 0.12) * 0.14) : (1.0 + Math.sin(t * (14 + tier * 3)) * (0.02 + tier * 0.008)));

    // Positioned cleanly in upper-center open zone (x=392, y=206), clear of Image Phenotype card and channel!
    var cx = 392;
    var cy = 206;
    var jitterX = tier >= 3 && t < 0.9 ? (Math.random() - 0.5) * (tier * 2.2) : 0;
    var jitterY = tier >= 3 && t < 0.9 ? (Math.random() - 0.5) * (tier * 1.8) : 0;
    var tilt = Math.sin(t * (12 + tier * 4) + b.seed) * (0.03 + tier * 0.013);

    // Tier 4-5: Brief electric neon border strobe around viewport
    if (tier >= 4 && t < 0.75) {
      ctx.save();
      var strobe = Math.abs(Math.sin(t * 28)) * (1 - t / 0.75);
      ctx.strokeStyle = (Math.floor(t * 22) % 2 === 0) ? b.primary : b.accent;
      ctx.globalAlpha = strobe * 0.65;
      ctx.lineWidth = tier === 5 ? 10 : 6;
      ctx.strokeRect(4, HUD_H + 4, W - 8, H - HUD_H - 8);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx + jitterX, cy + jitterY);
    ctx.rotate(tilt);
    ctx.scale(slam, slam);

    // Expanding shockwave rings & chaotic arcade starburst speed-lines
    var ringR = 26 + t * (110 + tier * 24);
    if (t < 0.65) {
      ctx.strokeStyle = b.accent;
      ctx.globalAlpha = alpha * (1 - t / 0.65) * 0.75;
      ctx.lineWidth = 2.5 + tier * 0.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, ringR * 1.65, ringR * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (tier >= 2) {
      var rays = 8 + tier * 4;
      var rayPalette = ['#06b6d4', '#10b981', '#ec4899', '#f59e0b', '#8b5cf6'];
      ctx.globalAlpha = alpha * Math.min(0.85, 0.35 + tier * 0.1);
      for (var r = 0; r < rays; r++) {
        var ra = (r / rays) * Math.PI * 2 + t * (tier * 0.85) * (r % 2 === 0 ? 1 : -1);
        var rIn = 58 + Math.sin(t * 20 + r) * 8;
        var rOut = 92 + tier * 14 + Math.cos(t * 24 + r * 2) * 14;
        ctx.strokeStyle = rayPalette[(r + Math.floor(t * 14)) % rayPalette.length];
        ctx.lineWidth = tier >= 4 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * rIn * 1.4, Math.sin(ra) * rIn * 0.46);
        ctx.lineTo(Math.cos(ra) * rOut * 1.55, Math.sin(ra) * rOut * 0.52);
        ctx.stroke();
      }
    }

    // Main Chaotic Arcade Headline with RGB Chromatic Aberration Glitch Split!
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    var fontSize = 24 + tier * 3;
    ctx.font = '900 ' + fontSize + 'px "Inter", -apple-system, sans-serif';

    var split = 1.5 + tier * 1.35 + Math.sin(t * 42) * (tier * 0.6);
    // Cyan glitch echo
    ctx.fillStyle = '#06b6d4';
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillText(b.title, -split, -split * 0.45);
    // Magenta glitch echo
    ctx.fillStyle = '#ec4899';
    ctx.globalAlpha = alpha * 0.72;
    ctx.fillText(b.title, split, split * 0.45);

    // Crisp thick halo outline + kinetic gradient fill
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? '#070c16' : '#ffffff';
    ctx.strokeText(b.title, 0, 0);

    var txtGrad = ctx.createLinearGradient(-140, -18, 140, 12);
    if (tier >= 5) {
      var shift = Math.floor(t * 16) % 3;
      txtGrad.addColorStop(0, shift === 0 ? '#f59e0b' : (shift === 1 ? '#ec4899' : '#06b6d4'));
      txtGrad.addColorStop(0.5, shift === 0 ? '#ec4899' : (shift === 1 ? '#06b6d4' : '#10b981'));
      txtGrad.addColorStop(1, shift === 0 ? '#06b6d4' : (shift === 1 ? '#f59e0b' : '#ec4899'));
    } else {
      txtGrad.addColorStop(0, b.primary);
      txtGrad.addColorStop(1, b.accent);
    }
    ctx.fillStyle = txtGrad;
    ctx.fillText(b.title, 0, 0);

    // Punchy Arcade Subtitle Pill Ribbon underneath
    ctx.font = '700 11px "JetBrains Mono", monospace';
    var subW = ctx.measureText(b.sub).width + 26;
    ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? 'rgba(255, 255, 255, 0.94)' : 'rgba(15, 23, 42, 0.92)';
    roundRectPath(ctx, -subW / 2, 10, subW, 22, 11);
    ctx.fill();
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = OPTIC_MODES[opticIndex] === 'FLUOR' ? '#0f172a' : '#f8fafc';
    ctx.fillText(b.sub, 0, 25);

    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state.screenShake > 0.2 && state.mode === 'PLAYING') {
      var sx = (Math.random() - 0.5) * state.screenShake;
      var sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }
    var theme = getTheme();
    var modeName = OPTIC_MODES[opticIndex];

    // 1. Microfluidic Chip, Streamlines, Laser & Sort Jet
    drawMicrofluidicChip(theme);

    // 2. Flowing Cells
    if (state.mode === 'TITLE') {
      for (var ai = 0; ai < attractCells.length; ai++) {
        var ac = attractCells[ai];
        drawSinglePhenoCell(ac.x, ac.y, ac.r, ac.pheno, ac.angle, modeName);
      }
      drawFlowAndFrequencyMeters(theme);
      drawImagePhenotypeCard(theme);
      drawLiveGatePlot(theme);
      drawTopHUD(theme);
      drawTitleOverlay(theme);
      return;
    }

    for (var i = 0; i < state.cells.length; i++) {
      drawCellEntity(state.cells[i], modeName);
    }

    // 3. Particles
    for (var pt = 0; pt < state.particles.length; pt++) {
      var part = state.particles[pt];
      ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Score & Feedback Popups
    for (var po = 0; po < state.popups.length; po++) {
      var pop = state.popups[po];
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife * 1.4));
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // 5. Instrument Widgets & HUD
    drawFlowAndFrequencyMeters(theme);
    drawImagePhenotypeCard(theme);
    drawLiveGatePlot(theme);
    drawTopHUD(theme);

    // 6. Chaotic Arcade Sort Streak Overlay & Confetti
    if (state.mode === 'PLAYING') {
      drawStreakOverlay(theme);
    }

    // 7. Floating Toast Banner (e.g. Gate Shift Announcement — tucked slightly higher if streak banner is active)
    if (state.toast && state.mode === 'PLAYING' && !state.streakBanner) {
      var tw = Math.min(460, ctx.measureText(state.toast.text).width + 64);
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.toast.timer * 1.5);
      ctx.fillStyle = theme.cardBg;
      roundRectPath(ctx, W / 2 - tw / 2, 162, tw, 34, 17);
      ctx.fill();
      ctx.strokeStyle = state.toast.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillStyle = state.toast.color;
      ctx.fillText(state.toast.text, W / 2, 183);
      ctx.restore();
    }

    // 8. Pause or Game Over Overlay
    if (state.mode === 'PAUSED') {
      drawPauseOverlay(theme);
    } else if (state.mode === 'GAMEOVER') {
      drawGameOverOverlay(theme);
    }
  }

  // --------------------------------------------------------------------------
  // Input Handling & Toolbar Controls
  // --------------------------------------------------------------------------
  var btnMute = document.getElementById('btn-ld-mute');
  var btnCv = document.getElementById('btn-ld-cv');
  var btnOptics = document.getElementById('btn-ld-optics');
  var btnPause = document.getElementById('btn-ld-pause');
  var btnRestart = document.getElementById('btn-ld-restart');
  var btnTouchPulse = document.getElementById('btn-ld-touch-pulse');
  var statusDot = document.getElementById('laminar-status-dot');

  function updateToolbarButtons() {
    if (btnMute) {
      btnMute.textContent = isMuted ? 'SFX: OFF' : 'SFX: ON';
      btnMute.classList.toggle('is-active', !isMuted);
    }
    if (btnCv) {
      btnCv.textContent = cvOverlay ? 'CV: ON' : 'CV: OFF';
      btnCv.classList.toggle('is-active', cvOverlay);
    }
    if (btnOptics) {
      btnOptics.textContent = 'OPTICS: ' + OPTIC_LABELS[OPTIC_MODES[opticIndex]];
      btnOptics.classList.toggle('is-active', opticIndex !== 0);
    }
    if (btnPause) {
      btnPause.textContent = state.mode === 'PAUSED' ? 'RESUME' : 'PAUSE';
      btnPause.classList.toggle('is-active', state.mode === 'PAUSED');
    }
  }

  function cycleOptics() {
    opticIndex = (opticIndex + 1) % OPTIC_MODES.length;
    updateToolbarButtons();
    if (state.mode === 'PLAYING') {
      state.toast = { text: 'OPTICAL MODE: ' + OPTIC_LABELS[OPTIC_MODES[opticIndex]], color: '#0284c7', timer: 1.8 };
    }
  }

  function togglePause() {
    if (state.mode === 'PLAYING') state.mode = 'PAUSED';
    else if (state.mode === 'PAUSED') state.mode = 'PLAYING';
    updateToolbarButtons();
  }

  function isPulseKey(e) {
    var kc = e.keyCode || e.which || 0;
    return (
      kc === 32 || kc === 40 ||
      e.code === 'Space' || e.code === 'ArrowDown' ||
      e.key === ' ' || e.key === 'Space' || e.key === 'Spacebar' || e.key === 'ArrowDown'
    );
  }

  window.addEventListener('keydown', function (e) {
    if (isPulseKey(e)) {
      e.preventDefault();
      if (!e.repeat) triggerSortPulse();
      return;
    }
    if (e.code === 'Enter') {
      if (state.mode === 'TITLE' || state.mode === 'GAMEOVER') {
        e.preventDefault();
        startNewRun();
      } else if (state.mode === 'PAUSED') {
        e.preventDefault();
        togglePause();
      }
    } else if (e.key === 'p' || e.key === 'P') {
      togglePause();
    } else if (e.key === 'n' || e.key === 'N') {
      isMuted = !isMuted;
      updateToolbarButtons();
    } else if (e.key === 'v' || e.key === 'V') {
      cvOverlay = !cvOverlay;
      updateToolbarButtons();
    } else if (e.key === 'f' || e.key === 'F') {
      cycleOptics();
    }
  }, { capture: true, passive: false });

  window.addEventListener('keypress', function (e) {
    if (isPulseKey(e)) {
      e.preventDefault();
    }
  }, { capture: true, passive: false });

  window.addEventListener('keyup', function (e) {
    if (isPulseKey(e)) {
      e.preventDefault();
      releaseSortPulse();
    }
  }, { capture: true, passive: false });

  // Canvas pointer click/tap starts run, resumes pause, or fires pulse
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (canvas.focus) canvas.focus({ preventScroll: true });
    if (state.mode === 'PAUSED') {
      togglePause();
    } else {
      triggerSortPulse();
    }
  });
  window.addEventListener('pointerup', releaseSortPulse);
  window.addEventListener('blur', releaseSortPulse);

  // Toolbar button events
  if (btnMute) btnMute.addEventListener('click', function () { isMuted = !isMuted; updateToolbarButtons(); btnMute.blur(); });
  if (btnCv) btnCv.addEventListener('click', function () { cvOverlay = !cvOverlay; updateToolbarButtons(); btnCv.blur(); });
  if (btnOptics) btnOptics.addEventListener('click', function () { cycleOptics(); btnOptics.blur(); });
  if (statusDot) statusDot.addEventListener('click', function () { cycleOptics(); });
  if (btnPause) btnPause.addEventListener('click', function () { togglePause(); btnPause.blur(); });
  if (btnRestart) btnRestart.addEventListener('click', function () { startNewRun(); btnRestart.blur(); });

  // Mobile Touch Pulse Pad
  if (btnTouchPulse) {
    btnTouchPulse.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      btnTouchPulse.classList.add('pressed');
      triggerSortPulse();
    }, { passive: false });
    var relTouch = function () {
      btnTouchPulse.classList.remove('pressed');
      releaseSortPulse();
    };
    btnTouchPulse.addEventListener('pointerup', relTouch);
    btnTouchPulse.addEventListener('pointercancel', relTouch);
    btnTouchPulse.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  updateToolbarButtons();

  // --------------------------------------------------------------------------
  // Main Animation Loop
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
