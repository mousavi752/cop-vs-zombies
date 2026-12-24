(() => {
  'use strict';
  const canvas = document.getElementById('game'),
    ctx = canvas.getContext('2d'),
    overlay = document.getElementById('overlay'),
    start = document.getElementById('start');
  const W = 960,
    H = 600,
    arena = { x: 24, y: 70, w: 912, h: 478 };
  let weaponLevels = [1, 1, 1];
  let keys = {},
    mouse = { x: 650, y: 300, down: false },
    state = 'title',
    player,
    enemies = [],
    bullets = [],
    particles = [],
    pickups = [],
    towers = [],
    bots = [],
    decals = [],
    floor = 1,
    wave = 1,
    timer = 0,
    spawnQueue = 0,
    spawnTimer = 0,
    phase = 'wave',
    phaseTimer = 0,
    weapon = 0,
    build = 0,
    message = '',
    messageTime = 0,
    kills = 0,
    last = 0,
    shake = 0;
  // Pacing and tension
  let waveTimer = 0,
    surgeTimer = 0,
    raged = false,
    blackoutIn = Infinity,
    blackoutTime = 0,
    streak = 0,
    streakTimer = 0,
    freezeTime = 0,
    slowTime = 0,
    nearDeathCooldown = 0,
    mutations = [],
    shells = [],
    best = loadBest(),
    hint = null,
    hintQueue = [],
    seenHints = loadHints();
  let perkChoices = [],
    perkOpenedAt = 0,
    growlTimer = 3,
    heartTimer = 0;
  const loadout = document.querySelector('.loadout');
  const weapons = [
    { name: 'PISTOL', rate: 0.37, damage: 16, speed: 560, color: '#f7d58d', mag: 12, reload: 0.95 },
    { name: 'UZI', rate: 0.105, damage: 6, speed: 610, color: '#f6c477', mag: 30, reload: 1.3 },
    { name: 'BAT', rate: 0.48, damage: 42, speed: 0, color: '#e8d2a0', mag: 0, reload: 0 },
  ];
  // Each floor has its own layout. walls and water are [x, y, width, height]; vents are [x, y].
  // Gaps between walls must stay wider than 60 so the boss can fit through.
  const floors = [
    {
      name: 'THE HOLDING CELLS',
      boss: 'THE WARDEN',
      theme: 'cells',
      walls: [
        [216, 70, 24, 124],
        [468, 70, 24, 110],
        [720, 70, 24, 124],
        [216, 424, 24, 124],
        [468, 438, 24, 110],
        [720, 424, 24, 124],
        [288, 296, 96, 28],
        [576, 296, 96, 28],
      ],
      water: [],
      vents: [],
      lamps: [
        [200, 200],
        [480, 410],
        [770, 190],
      ],
      palette: {
        tiles: ['#4b5864', '#46525d', '#424d58'],
        grout: '#2b333b',
        edge: '#586673',
        wall: '#232b33',
        trim: '#5d6f7d',
        light: '#8ea3b3',
        stain: '#1c2a1eaa',
        dark: '#060a14d6',
        lamp: '#a9c8ff',
      },
    },
    {
      name: 'THE DRAINAGE',
      boss: 'THE BLOATER',
      theme: 'drain',
      walls: [
        [176, 160, 48, 48],
        [176, 410, 48, 48],
        [736, 160, 48, 48],
        [736, 410, 48, 48],
        [320, 164, 24, 96],
        [320, 358, 24, 96],
        [616, 164, 24, 96],
        [616, 358, 24, 96],
      ],
      water: [
        [440, 83, 80, 456],
        [29, 284, 902, 54],
      ],
      vents: [],
      lamps: [
        [170, 390],
        [480, 190],
        [800, 400],
      ],
      palette: {
        tiles: ['#465c49', '#415643', '#3c503f'],
        grout: '#26352a',
        edge: '#526b54',
        wall: '#1d2c23',
        trim: '#4d6b55',
        light: '#86ab86',
        stain: '#16261aaa',
        dark: '#040f0ad6',
        lamp: '#a6f08c',
      },
    },
    {
      name: 'THE BOILER ROOM',
      boss: 'THE UNDERTAKER',
      theme: 'boiler',
      walls: [
        [250, 170, 130, 56],
        [580, 170, 130, 56],
        [250, 392, 130, 56],
        [580, 392, 130, 56],
        [110, 270, 56, 80],
        [794, 270, 56, 80],
      ],
      water: [],
      vents: [
        [480, 200],
        [480, 420],
        [315, 310],
        [645, 310],
      ],
      lamps: [
        [191, 95],
        [515, 95],
        [839, 95],
        [480, 430],
      ],
      palette: {
        tiles: ['#614a3e', '#5a4439', '#533e34'],
        grout: '#33241e',
        edge: '#70574a',
        wall: '#2b1c17',
        trim: '#7d5340',
        light: '#b9805c',
        stain: '#1f1a12aa',
        dark: '#120704d2',
        lamp: '#ff9550',
      },
    },
  ];
  const enemyTypes = {
    normal: { hp: 44, speed: 58, damage: 11, r: 14, scrap: 5, color: '#778c66' },
    fast: { hp: 30, speed: 86, damage: 9, r: 11, scrap: 4, color: '#9aa979' },
    sprinter: { hp: 18, speed: 122, damage: 7, r: 10, scrap: 4, color: '#a8735f' },
    spitter: { hp: 36, speed: 52, damage: 9, r: 13, scrap: 7, color: '#7d6b94' },
    exploder: { hp: 38, speed: 76, damage: 24, r: 15, scrap: 6, color: '#b0673f' },
    brute: { hp: 120, speed: 50, damage: 24, r: 18, scrap: 12, color: '#6d7f8c' },
    boss: { hp: 700, speed: 50, damage: 22, r: 28, scrap: 90, color: '#9c745a' },
  };
  const perks = [
    { id: 'pierce', name: 'PIERCING ROUNDS', text: ['Your bullets pass', 'through 1 more zombie'], max: 3 },
    { id: 'rate', name: 'QUICK HANDS', text: ['Attack and reload', '15% faster'], max: 3 },
    { id: 'power', name: 'HEAVY HITTER', text: ['+20% damage', 'with every weapon'], max: 3 },
    { id: 'leech', name: 'BLOOD PAY', text: ['Heal 1 health', 'for every 2 kills'], max: 3 },
    { id: 'health', name: 'THICK SKIN', text: ['+25 max health', 'and heal 25 now'], max: 3 },
    { id: 'scrap', name: 'SCAVENGER', text: ['+25% scrap, collected', 'from further away'], max: 3 },
    { id: 'speed', name: 'FAST BOOTS', text: ['Move 10% faster', ''], max: 3 },
    { id: 'dash', name: 'LIGHT FEET', text: ['Dash recharges', '25% faster'], max: 3 },
    { id: 'engineer', name: 'ENGINEER', text: ['+20% turret damage', 'and turret health'], max: 3 },
    // Bonuses never run out. They fill the cards once real perks are maxed.
    {
      id: 'ration',
      name: 'FIELD RATIONS',
      text: ['Heal 60 health', 'right now'],
      max: Infinity,
      bonus: true,
    },
    { id: 'cache', name: 'SCRAP CACHE', text: ['Get 200 scrap', 'right now'], max: Infinity, bonus: true },
    {
      id: 'overhaul',
      name: 'OVERHAUL',
      text: ['Fully repair', 'all your turrets'],
      max: Infinity,
      bonus: true,
    },
  ];
  // Turret types by number key. The first entry is empty so that key 1 is index 1.
  const TURRETS = [
    null,
    {
      name: 'CANNON',
      unlock: 1,
      cost: 50,
      hp: 150,
      range: 220,
      rate: 0.6,
      damage: 20,
      color: '#a78354',
      barrel: '#d3ba83',
      light: '#ffc46b',
    },
    {
      name: 'LASER',
      unlock: 3,
      cost: 85,
      hp: 120,
      range: 260,
      rate: 1.15,
      damage: 32,
      color: '#478d88',
      barrel: '#9ce4d9',
      light: '#6fe8e0',
    },
    {
      name: 'FLAMER',
      unlock: 5,
      cost: 65,
      hp: 260,
      range: 105,
      rate: 0.12,
      damage: 5,
      color: '#9c4a2f',
      barrel: '#f08a3c',
      light: '#ff8a3c',
    },
    {
      name: 'FROST',
      unlock: 6,
      cost: 55,
      hp: 170,
      range: 130,
      rate: 0.9,
      damage: 4,
      color: '#4a6f9c',
      barrel: '#bfe3ff',
      light: '#8cc8ff',
    },
    {
      name: 'MORTAR',
      unlock: 7,
      cost: 115,
      hp: 130,
      range: 380,
      minRange: 80,
      rate: 2.6,
      damage: 50,
      color: '#5f6b4a',
      barrel: '#b8c48a',
      light: '#e0d080',
    },
  ];
  const TURRET_TILE = 32,
    TURRET_MAX_LEVEL = 5,
    SHELL = { flight: 0.75, radius: 62 };
  // Hired bots only come in between rounds, so they never fight for the player.
  const BOT = { unlock: 4, cost: 90, max: 3, r: 10, speed: 150, healRate: 60, reach: 30, visit: 10 };
  // New tools arrive one round at a time, so there is only ever one new thing to learn.
  // unlock counts the rounds played before the tool becomes available.
  const GUN_UPGRADE = { name: 'GUN UPGRADE', unlock: 2 },
    TOOLS = [
      ...TURRETS.slice(1).map((t, i) => ({ key: String(i + 1), name: t.name, unlock: t.unlock })),
      { key: '6', name: 'REPAIR BOT', unlock: BOT.unlock },
      { key: 'E', ...GUN_UPGRADE },
    ];
  // Each hint is shown once ever, and goes away as soon as the player does what it says.
  const HINT_TIME = 12,
    HINTS = {
      move: { text: 'MOVE WITH  W A S D', done: () => player.moving },
      shoot: { text: 'AIM WITH THE MOUSE  ·  HOLD CLICK TO SHOOT', done: () => mouse.down },
      dash: { text: 'PRESS SPACE TO DASH OUT OF TROUBLE', done: () => player.dash > 0 },
      scrap: { text: 'WALK OVER SCRAP TO PICK IT UP  ·  YOU BUY THINGS WITH IT' },
      build: { text: 'PRESS 1, THEN CLICK OR DRAG TO BUILD TURRETS', done: () => towers.length > 0 },
      gun: { text: 'PRESS E TO MAKE YOUR GUN STRONGER', done: () => weaponLevels.some((level) => level > 1) },
      bot: { text: 'PRESS 6 TO HIRE A BOT  ·  IT FIXES TURRETS BETWEEN ROUNDS', done: () => bots.length > 0 },
      fix: { text: 'POINT AT A DAMAGED TURRET AND PRESS F TO FIX IT' },
      captured: { text: 'A RED TURRET WORKS FOR THE DEAD  ·  SHOOT IT TO TAKE IT BACK' },
      brute: { text: 'BIG ONES WITH YELLOW HELMETS BREAK YOUR TURRETS' },
      exploder: { text: 'GLOWING ONES EXPLODE  ·  SHOOT THEM FROM FAR AWAY' },
      spitter: { text: 'PURPLE ONES SPIT ACID  ·  KEEP MOVING' },
    };
  // From floor 4 on, each floor gets random mutations, and deeper floors get more of them.
  const MUTATIONS = [
    { id: 'frenzy', name: 'FRENZY' },
    { id: 'thick', name: 'THICK HIDE' },
    { id: 'swarm', name: 'SWARM' },
    { id: 'dark', name: 'DEAD LAMPS' },
    { id: 'volatile', name: 'VOLATILE' },
    { id: 'siege', name: 'SIEGE' },
  ];
  const PERK_CARD = { w: 250, h: 190, gap: 25, y: 215 },
    PERK_LOCK = 600;
  const DASH = { speed: 620, time: 0.16, cooldown: 1.6 },
    LUNGE = { range: 150, windup: 0.45, speed: 330, time: 0.35 },
    BLAST = { radius: 78, trigger: 46, fuse: 0.6 };
  const rand = (a, b) => a + Math.random() * (b - a),
    clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const SWING_TIME = 0.16,
    DRAW_TIME = 0.35;
  const RAGE_COUNT = 5,
    STREAK_TIME = 3,
    STREAK_STEP = 5,
    STREAK_TIERS = 4;
  const VENT = { cycle: 6, warn: 1, burst: 1, radius: 44 };
  const puddles = Array.from({ length: 9 }, (_, i) => ({
    ...floorSpot(i + 200),
    r: 18 + scatter(i + 300) * 18,
  })).filter((p) => ![...floors[1].walls, ...floors[1].water].some((box) => touchesBox(box, p.x, p.y, p.r)));
  function reset() {
    startAudio();
    const selected = loadout.querySelector('input:checked');
    weapon = selected ? Number(selected.value) : 0;
    weaponLevels = [1, 1, 1];
    player = {
      x: W / 2,
      y: 310,
      hp: 100,
      ammo: weapons.map((w) => w.mag),
      reload: 0,
      max: 100,
      scrap: 120,
      fire: 0,
      inv: 0,
      angle: 0,
      step: 0,
      dash: 0,
      flash: 0,
      swing: 0,
      moving: false,
      dashCooldown: 0,
      dashAngle: 0,
      chill: 0,
      perks: Object.fromEntries(perks.map((p) => [p.id, 0])),
    };
    enemies = [];
    bullets = [];
    particles = [];
    pickups = [];
    towers = [];
    bots = [];
    decals = [];
    shells = [];
    mutations = [];
    floor = 1;
    wave = 1;
    kills = 0;
    build = 0;
    timer = 0;
    shake = 0;
    streak = 0;
    streakTimer = 0;
    freezeTime = 0;
    slowTime = 0;
    nearDeathCooldown = 0;
    blackoutTime = 0;
    hint = null;
    hintQueue = [];
    mouse.down = false;
    state = 'playing';
    music?.start(0);
    overlay.classList.add('hidden');
    beginWave();
  }

  // Sound: everything is synthesized, so there are no audio files to load.
  let audio = null,
    master = null,
    noiseBuffer = null,
    muffler = null,
    music = null,
    muted = false;
  const lastPlayed = {};
  function startAudio() {
    if (audio) {
      audio.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audio = new AudioCtx();
    master = audio.createGain();
    master.gain.value = muted ? 0 : 0.5;
    // Everything passes a filter (muffles sound at low health) and a compressor (stops loud pile-ups).
    muffler = audio.createBiquadFilter();
    muffler.type = 'lowpass';
    muffler.frequency.value = 18000;
    master.connect(muffler);
    const compressor = audio.createDynamicsCompressor();
    muffler.connect(compressor);
    compressor.connect(audio.destination);
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const musicVolume = audio.createGain();
    musicVolume.gain.value = 0.85;
    musicVolume.connect(master);
    music = createMusic(audio, musicVolume, noiseBuffer);
  }
  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    announce(muted ? 'SOUND OFF' : 'SOUND ON', 1);
  }
  function envelope(volume, duration, delay) {
    const gain = audio.createGain(),
      t = audio.currentTime + delay;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    gain.connect(master);
    return { gain, t };
  }
  function tone(type, from, to, duration, volume, delay = 0) {
    const { gain, t } = envelope(volume, duration, delay),
      osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + duration);
  }
  function noise(cutoff, duration, volume) {
    const { gain, t } = envelope(volume, duration, 0),
      source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    source.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    source.connect(filter);
    filter.connect(gain);
    source.start(t, Math.random() * 0.5);
    source.stop(t + duration);
  }
  const sounds = {
    pistol() {
      noise(2600, 0.14, 0.5);
      tone('square', 220, 60, 0.09, 0.18);
    },
    uzi() {
      noise(3400, 0.07, 0.3);
      tone('square', 300, 90, 0.05, 0.1);
    },
    bat() {
      noise(900, 0.13, 0.35);
    },
    hit() {
      noise(700, 0.06, 0.25);
    },
    kill() {
      tone('sawtooth', 150, 45, 0.22, 0.2);
      noise(500, 0.15, 0.3);
    },
    hurt() {
      tone('sawtooth', 240, 70, 0.25, 0.35);
    },
    pickup() {
      tone('triangle', 700, 1200, 0.09, 0.2);
    },
    dash() {
      noise(1800, 0.18, 0.3);
    },
    cannon() {
      noise(1200, 0.12, 0.25);
    },
    laser() {
      tone('sawtooth', 1300, 300, 0.12, 0.1);
    },
    spit() {
      tone('sine', 420, 140, 0.18, 0.25);
    },
    lunge() {
      tone('sawtooth', 110, 260, 0.25, 0.2);
    },
    fuse() {
      tone('square', 600, 900, 0.1, 0.12);
      tone('square', 700, 1100, 0.1, 0.12, 0.2);
      tone('square', 800, 1300, 0.1, 0.12, 0.4);
    },
    explode() {
      noise(500, 0.5, 0.9);
      tone('sine', 120, 30, 0.4, 0.6);
    },
    growl() {
      tone('sawtooth', rand(65, 95), rand(40, 55), rand(0.5, 0.9), 0.12);
    },
    heart() {
      tone('sine', 70, 40, 0.12, 0.7);
      tone('sine', 62, 36, 0.14, 0.5, 0.18);
    },
    clear() {
      tone('triangle', 440, 440, 0.12, 0.25);
      tone('triangle', 660, 660, 0.2, 0.25, 0.12);
    },
    perk() {
      tone('triangle', 520, 1040, 0.2, 0.25);
    },
    boss() {
      tone('sawtooth', 90, 38, 1.2, 0.4);
    },
    build() {
      tone('square', 180, 260, 0.09, 0.2);
    },
    empty() {
      tone('square', 900, 500, 0.03, 0.12);
    },
    reload() {
      noise(3000, 0.05, 0.3);
      tone('square', 320, 200, 0.05, 0.12);
    },
    loaded() {
      noise(4200, 0.04, 0.35);
      tone('square', 420, 640, 0.06, 0.14);
    },
    siren() {
      for (let i = 0; i < 2; i++) {
        tone('sawtooth', 380, 820, 0.4, 0.16, i * 0.8);
        tone('sawtooth', 820, 380, 0.4, 0.16, i * 0.8 + 0.4);
      }
    },
    rage() {
      tone('sawtooth', 180, 420, 0.5, 0.3);
      tone('sawtooth', 190, 380, 0.6, 0.25, 0.08);
    },
    powerDown() {
      tone('sawtooth', 320, 30, 1.1, 0.35);
    },
    powerUp() {
      tone('triangle', 80, 440, 0.4, 0.25);
    },
    steam() {
      noise(5000, 0.8, 0.22);
    },
    streak() {
      const base = 440 * (1 + streakTier() * 0.25);
      tone('triangle', base, base, 0.08, 0.25);
      tone('triangle', base * 1.5, base * 1.5, 0.14, 0.25, 0.07);
    },
    streakLost() {
      tone('triangle', 420, 160, 0.25, 0.18);
    },
    capture() {
      tone('square', 660, 110, 0.5, 0.3);
      tone('sawtooth', 330, 60, 0.7, 0.3, 0.1);
    },
    flame() {
      noise(900, 0.16, 0.12);
    },
    frost() {
      tone('sine', 1500, 2300, 0.18, 0.06);
    },
    mortar() {
      noise(500, 0.2, 0.4);
      tone('sine', 180, 60, 0.2, 0.3);
    },
    weld() {
      if (Math.random() < 0.25) noise(6000, 0.04, 0.07);
    },
    clank() {
      noise(2200, 0.05, 0.2);
      tone('square', 240, 130, 0.05, 0.1);
    },
    nearDeath() {
      tone('sine', 1400, 900, 0.9, 0.2);
      tone('sine', 60, 30, 0.6, 0.8);
    },
  };
  function play(name) {
    if (!audio || muted) return;
    // Many hits can land in one frame; a short gap keeps them from stacking into clipping.
    if (audio.currentTime - (lastPlayed[name] ?? -1) < 0.04) return;
    lastPlayed[name] = audio.currentTime;
    sounds[name]();
  }

  function announce(s, t = 2.5) {
    message = s;
    messageTime = t;
  }
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  // The three maps repeat forever while the floor number keeps growing.
  function currentMap() {
    return floors[(floor - 1) % floors.length];
  }
  function mutated(id) {
    return mutations.some((m) => m.id === id);
  }
  function maxAlive() {
    return Math.min(65, 42 + waveStrength());
  }
  function loadBest() {
    try {
      return JSON.parse(localStorage.getItem('dead-shift-best'));
    } catch {
      return null;
    }
  }
  // Returns true when this run went deeper than any run before it.
  function saveBest() {
    const depth = (run) => run.floor * 1e6 + run.wave * 1e5 + Math.min(run.kills, 99999),
      run = { floor, wave, kills };
    if (best && depth(run) <= depth(best)) return false;
    best = run;
    try {
      localStorage.setItem('dead-shift-best', JSON.stringify(run));
    } catch {
      // Storage can be blocked. The record then lasts until the page closes.
    }
    return true;
  }
  function bestText() {
    return best ? `BEST RUN: FLOOR ${pad(best.floor)}, WAVE ${pad(best.wave)}, ${best.kills} KILLS` : '';
  }
  function unlocked(tool) {
    return waveStrength() >= tool.unlock;
  }
  function loadHints() {
    try {
      return new Set(JSON.parse(localStorage.getItem('dead-shift-hints')) || []);
    } catch {
      return new Set();
    }
  }
  function showHint(id) {
    if (!seenHints.has(id) && hint?.id !== id && !hintQueue.includes(id)) hintQueue.push(id);
  }
  function updateHints(dt) {
    if (!hint) {
      if (hintQueue.length) hint = { id: hintQueue.shift(), time: 0, done: false };
      return;
    }
    const { done } = HINTS[hint.id];
    hint.time += dt;
    hint.done ||= Boolean(done?.());
    // Stay readable for a moment even when the player is quick.
    if (hint.time < (hint.done ? 1.2 : done ? HINT_TIME : 6)) return;
    seenHints.add(hint.id);
    hint = null;
    try {
      localStorage.setItem('dead-shift-hints', JSON.stringify([...seenHints]));
    } catch {
      // Storage can be blocked. Hints then show again after a page reload.
    }
  }
  // The very first zombies wait until a new player has found the basic controls.
  function learningBasics() {
    return ['move', 'shoot'].some((id) => hint?.id === id || hintQueue.includes(id));
  }
  function beginWave() {
    const n = waveStrength();
    phase = 'wave';
    // Starts small and catches up later, so the first floors leave room to learn.
    spawnQueue = Math.round(Math.min(110, 8 + n * 4 + n * n * 0.1) * (mutated('swarm') ? 1.4 : 1));
    spawnTimer = 0.8;
    waveTimer = floor === 1 ? Infinity : Math.min(70, 40 + n * 2);
    raged = false;
    surgeTimer = n >= 3 ? rand(8, 11) : Infinity;
    blackoutIn = n >= 4 ? rand(7, 14) : Infinity;
    const tool = TOOLS.find((t) => t.unlock === n);
    if (tool) announce('NEW  /  PRESS ' + tool.key + ' FOR ' + tool.name, 5);
    else announce('FLOOR ' + pad(floor) + '  /  WAVE ' + pad(wave));
    if (n === 0) ['move', 'shoot', 'dash'].forEach(showHint);
    if (n === TURRETS[1].unlock) showHint('build');
    if (n === GUN_UPGRADE.unlock) showHint('gun');
    if (n === BOT.unlock) showHint('bot');
  }
  function enterNextFloor() {
    floor++;
    wave = 1;
    bullets = [];
    decals = [];
    particles = [];
    for (const p of pickups) player.scrap += p.value;
    pickups = [];
    // The next floor has a different layout, so your turrets are sold off.
    for (const t of towers) if (!t.hostile) player.scrap += sellValue(t);
    towers = [];
    shells = [];
    const pool = [...MUTATIONS],
      count = Math.min(3, Math.floor((floor - 1) / 3));
    mutations = Array.from({ length: count }, () => pool.splice(Math.floor(rand(0, pool.length)), 1)[0]);
    player.x = W / 2;
    player.y = 310;
    fields.small = fields.boss = fields.turrets = null;
    for (const b of bots) b.inside = false;
    music?.start((floor - 1) % floors.length);
    beginWave();
  }
  function updateWave(dt) {
    if (learningBasics()) return;
    if (phase === 'wave') {
      waveTimer -= dt;
      spawnTimer -= dt;
      surgeTimer -= dt;
      if (spawnQueue > 0 && spawnTimer <= 0 && enemies.length < maxAlive()) {
        spawnPack(Math.floor(rand(3, 5.5) + waveStrength() / 5));
        spawnTimer = Math.max(0.8, rand(2.3, 3.2) - waveStrength() * 0.16);
      }
      if (spawnQueue > 0 && surgeTimer <= 0) {
        surgeTimer = rand(11, 14);
        announce('THEY ARE COMING FROM EVERYWHERE', 2);
        play('siren');
        shake = 5;
        for (let i = 0; i < 3; i++) spawnPack(Math.min(8, 2 + floor));
      }
      if (spawnQueue === 0 && enemies.length === 0) {
        if (wave < 3) {
          phase = 'break';
          phaseTimer = bots.length ? BOT.visit : 4;
          heal(15);
          play('clear');
          announce('WAVE CLEAR  /  +15 HEALTH', 3);
          openPerks();
        } else startBoss();
      } else if (spawnQueue === 0 && waveTimer <= 0) {
        if (wave < 3) {
          phase = 'break';
          phaseTimer = 0;
          announce('TOO SLOW  /  THEY KEEP COMING', 3);
          openPerks();
        } else startBoss();
      } else if (spawnQueue === 0) enrageLast();
    } else if (phase === 'break') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        wave++;
        beginWave();
      }
    } else if (phase === 'boss') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        spawnEnemy('boss', pickSpawnSide(), rand(0.3, 0.7));
        play('boss');
        phase = 'bossfight';
        spawnTimer = 7;
      }
    } else if (phase === 'bossfight') {
      const bossAlive = enemies.some((e) => e.type === 'boss');
      spawnTimer -= dt;
      if (bossAlive && spawnTimer <= 0) {
        spawnTimer = 8;
        if (enemies.length < 14 + waveStrength()) {
          spawnQueue = 3 + Math.floor(floor / 2);
          spawnPack(spawnQueue);
        }
      }
      if (!bossAlive && enemies.length) enrageLast();
      if (enemies.length) return;
      phase = 'transition';
      phaseTimer = 5;
      heal(40);
      player.scrap += 50;
      play('clear');
      announce('FLOOR CLEAR  /  +40 HEALTH +50 SCRAP', 4);
      openPerks();
    } else if (phase === 'transition') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) enterNextFloor();
    }
  }
  function startBoss() {
    phase = 'boss';
    phaseTimer = bots.length && !enemies.length ? BOT.visit : 3;
    raged = false;
    announce('WARNING  /  ' + currentMap().boss, 3);
    play('siren');
  }
  // The last few go berserk, so the end of a wave is a sprint instead of a cleanup.
  function enrageLast() {
    if (enemies.length > RAGE_COUNT) return;
    for (const e of enemies) if (e.type !== 'boss') e.rage = true;
    if (raged) return;
    raged = true;
    play('rage');
    announce('THE LAST ONES ARE ENRAGED', 1.8);
  }
  function updateBlackout(dt) {
    if (blackoutTime > 0) {
      blackoutTime -= dt;
      if (blackoutTime <= 0) play('powerUp');
      return;
    }
    if (phase !== 'wave') return;
    blackoutIn -= dt;
    if (blackoutIn <= 0) {
      blackoutIn = Infinity;
      blackoutTime = 8;
      play('powerDown');
      announce('BLACKOUT', 2);
    }
  }
  function lampPower() {
    if (mutated('dark')) return 0.12;
    if (blackoutTime > 0) return blackoutTime < 0.5 ? 1 - blackoutTime * 2 : 0;
    return blackoutIn < 1.2 && phase === 'wave' ? 0.55 + Math.sin(last / 70) * 0.4 : 1;
  }
  function streakTier() {
    return Math.min(STREAK_TIERS, Math.floor(streak / STREAK_STEP));
  }
  function addToStreak() {
    const before = streakTier();
    streak++;
    streakTimer = STREAK_TIME;
    if (streakTier() > before) play('streak');
  }
  function updateTension(dt) {
    nearDeathCooldown -= dt;
    // Breaks between waves do not cost the player their streak.
    if (streak > 0 && (phase === 'wave' || phase === 'bossfight')) {
      streakTimer -= dt;
      if (streakTimer <= 0) {
        if (streakTier() > 0) play('streakLost');
        streak = 0;
      }
    }
  }
  // 0 is calm, 1 is panic. Drives the music.
  function danger() {
    if (state === 'perk') return 0.12;
    let close = 0;
    for (const e of enemies) close += clamp(1 - dist(e, player) / 330, 0, 1);
    let level = 0.16 + close / 7 + (enemies.length / maxAlive()) * 0.4;
    if (phase === 'boss' || phase === 'bossfight') level += 0.3;
    if (blackoutTime > 0) level += 0.15;
    if (player.hp < player.max * 0.3) level += 0.2;
    return clamp(level, 0, 1);
  }
  function updateSound(dt) {
    if (!audio || !player) return;
    const muffled = state === 'perk' || (state === 'playing' && player.hp < player.max * 0.3);
    muffler.frequency.setTargetAtTime(muffled ? 1100 : 18000, audio.currentTime, 0.15);
    if (state === 'playing' || state === 'perk') music.update(danger(), dt);
  }

  // Map geometry
  function touchesBox([bx, by, bw, bh], x, y, r) {
    return Math.hypot(x - clamp(x, bx, bx + bw), y - clamp(y, by, by + bh)) < r;
  }
  function hitsWall(x, y, r) {
    return currentMap().walls.some((box) => touchesBox(box, x, y, r));
  }
  function inWater(o) {
    return currentMap().water.some((box) => touchesBox(box, o.x, o.y, 1));
  }
  function keepInRoom(o) {
    o.x = clamp(o.x, arena.x + 12, arena.x + arena.w - 12);
    o.y = clamp(o.y, arena.y + 12, arena.y + arena.h - 12);
  }
  // Moves a circle out of any wall it overlaps, and keeps it inside the room.
  function keepInBounds(o, r) {
    // Room first: a circle shoved past the edge could otherwise be pulled back into a wall.
    keepInRoom(o);
    for (const [bx, by, bw, bh] of currentMap().walls) {
      const nx = clamp(o.x, bx, bx + bw),
        ny = clamp(o.y, by, by + bh),
        d = Math.hypot(o.x - nx, o.y - ny);
      if (d >= r) continue;
      if (d > 0) {
        o.x = nx + ((o.x - nx) / d) * r;
        o.y = ny + ((o.y - ny) / d) * r;
        continue;
      }
      // Some walls touch the edge of the room, so only leave through sides that are inside it.
      const inside = (gap, room) => (room > r + 12 ? gap : Infinity),
        left = inside(o.x - bx, bx - arena.x),
        right = inside(bx + bw - o.x, arena.x + arena.w - bx - bw),
        top = inside(o.y - by, by - arena.y),
        bottom = inside(by + bh - o.y, arena.y + arena.h - by - bh),
        nearest = Math.min(left, right, top, bottom);
      if (nearest === left) o.x = bx - r;
      else if (nearest === right) o.x = bx + bw + r;
      else if (nearest === top) o.y = by - r;
      else o.y = by + bh + r;
    }
    keepInRoom(o);
  }
  // Distance along a direction to the first wall, or Infinity.
  function rayToWall(x, y, dx, dy, pad = 0) {
    let first = Infinity;
    for (const [bx, by, bw, bh] of currentMap().walls) {
      let near = 0,
        far = Infinity;
      for (const [origin, direction, low, high] of [
        [x, dx, bx - pad, bx + bw + pad],
        [y, dy, by - pad, by + bh + pad],
      ]) {
        if (Math.abs(direction) < 1e-9) {
          if (origin < low || origin > high) far = -1;
          continue;
        }
        const a = (low - origin) / direction,
          b = (high - origin) / direction;
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      }
      if (near <= far) first = Math.min(first, near);
    }
    return first;
  }
  function pathClear(a, b, pad = 0) {
    const d = dist(a, b);
    return d < 1 || rayToWall(a.x, a.y, (b.x - a.x) / d, (b.y - a.y) / d, pad) >= d;
  }

  // Pathfinding: a grid holding every cell's walking distance to the player. Zombies step downhill.
  const CELL = 24,
    COLS = 38,
    ROWS = 19,
    fields = { small: null, boss: null, turrets: null, timer: 0 };
  const cellCenter = (c, r) => ({ x: arena.x + CELL * (c + 0.5), y: arena.y + CELL * (r + 0.5) });
  function cellOf(o) {
    return {
      c: clamp(Math.floor((o.x - arena.x) / CELL), 0, COLS - 1),
      r: clamp(Math.floor((o.y - arena.y) / CELL), 0, ROWS - 1),
    };
  }
  function buildField(radius, goals = [player]) {
    const cost = new Float32Array(COLS * ROWS).fill(Infinity),
      open = [],
      queue = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const p = cellCenter(c, r);
        open.push(!hitsWall(p.x, p.y, radius));
      }
    for (const goal of goals) {
      const { c, r } = cellOf(goal);
      for (let y = Math.max(0, r - 1); y <= Math.min(ROWS - 1, r + 1); y++)
        for (let x = Math.max(0, c - 1); x <= Math.min(COLS - 1, c + 1); x++) {
          const p = cellCenter(x, y),
            start = dist(p, goal) / CELL;
          if (!open[y * COLS + x] || start >= cost[y * COLS + x] || !pathClear(p, goal)) continue;
          cost[y * COLS + x] = start;
          queue.push([x, y]);
        }
    }
    for (let head = 0; head < queue.length; head++) {
      const [x, y] = queue[head];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || !open[ny * COLS + nx]) continue;
          // No squeezing diagonally past a corner.
          if (dx && dy && (!open[y * COLS + nx] || !open[ny * COLS + x])) continue;
          const next = cost[y * COLS + x] + (dx && dy ? 1.42 : 1);
          if (next < cost[ny * COLS + nx] - 0.01) {
            cost[ny * COLS + nx] = next;
            queue.push([nx, ny]);
          }
        }
    }
    return cost;
  }
  function updateFields(dt) {
    fields.timer -= dt;
    if (fields.timer > 0 && fields.small) return;
    fields.timer = 0.2;
    fields.small = buildField(13);
    fields.boss = enemies.some((e) => e.type === 'boss') ? buildField(24) : null;
    const mine = towers.filter((t) => !t.hostile);
    fields.turrets = mine.length && enemies.some((e) => e.type === 'brute') ? buildField(17, mine) : null;
  }
  function wallRadius(e) {
    return e.type === 'boss' ? 24 : e.r - 1;
  }
  function pathAngle(
    e,
    goal = player,
    field = goal !== player ? fields.turrets : e.type === 'boss' ? fields.boss : fields.small,
  ) {
    const direct = Math.atan2(goal.y - e.y, goal.x - e.x);
    if (pathClear(e, goal, wallRadius(e) - 1)) return direct;
    if (!field) return direct;
    const { c, r } = cellOf(e);
    let best = Infinity,
      target = null;
    for (let y = Math.max(0, r - 1); y <= Math.min(ROWS - 1, r + 1); y++)
      for (let x = Math.max(0, c - 1); x <= Math.min(COLS - 1, c + 1); x++) {
        if (x === c && y === r) continue;
        const p = cellCenter(x, y),
          total = field[y * COLS + x] + dist(e, p) / CELL;
        if (total < best && pathClear(e, p)) {
          best = total;
          target = p;
        }
      }
    return target ? Math.atan2(target.y - e.y, target.x - e.x) : direct;
  }
  function ventState(i) {
    const t = (timer + i * 1.5) % VENT.cycle;
    if (t > VENT.cycle - VENT.burst) return 'burst';
    return t > VENT.cycle - VENT.burst - VENT.warn ? 'warn' : 'idle';
  }
  function updateVents(dt) {
    currentMap().vents.forEach(([x, y], i) => {
      if (ventState(i) !== 'burst') return;
      const vent = { x, y };
      play('steam');
      if (Math.random() < dt * 60)
        particles.push({
          x: x + rand(-14, 14),
          y: y + rand(-10, 10),
          vx: rand(-60, 60),
          vy: rand(-150, -40),
          life: rand(0.3, 0.7),
          color: '#e8ddd0',
          size: rand(4, 9),
        });
      if (dist(vent, player) < VENT.radius) hurtPlayer(10);
      for (const e of enemies)
        if (!e.dead && e.scald <= 0 && dist(vent, e) < VENT.radius + e.r / 2) {
          e.scald = 0.3;
          damage(e, 14, rand(0, 6));
        }
    });
  }

  function openPerks() {
    let available = perks.filter((p) => !p.bonus && player.perks[p.id] < p.max);
    if (available.length < 3) available = [...available, ...perks.filter((p) => p.bonus)];
    perkChoices = [];
    while (perkChoices.length < 3 && available.length)
      perkChoices.push(available.splice(Math.floor(rand(0, available.length)), 1)[0]);
    // The lock stops a player who is still clicking to shoot from picking a card by accident.
    perkOpenedAt = last;
    build = 0;
    mouse.down = false;
    state = 'perk';
  }
  function perkCard(i) {
    const { w, h, gap, y } = PERK_CARD,
      total = perkChoices.length * w + (perkChoices.length - 1) * gap;
    return { x: (W - total) / 2 + i * (w + gap), y, w, h };
  }
  function perkAt(x, y) {
    return perkChoices.findIndex((p, i) => {
      const c = perkCard(i);
      return x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h;
    });
  }
  function choosePerk(i) {
    const perk = perkChoices[i];
    if (state !== 'perk' || !perk || last - perkOpenedAt < PERK_LOCK) return;
    player.perks[perk.id]++;
    if (perk.id === 'health') {
      player.max += 25;
      player.hp = Math.min(player.max, player.hp + 25);
    }
    if (perk.id === 'engineer') for (const t of towers) resizeTurret(t);
    if (perk.id === 'ration') heal(60);
    if (perk.id === 'cache') player.scrap += 200;
    if (perk.id === 'overhaul') for (const t of towers) if (!t.hostile) t.hp = t.max;
    state = 'playing';
    play('perk');
    announce(perk.name, 1.5);
  }
  function skipBreak() {
    if (phase === 'break' || phase === 'boss' || phase === 'transition') phaseTimer = 0;
  }
  function heal(n) {
    player.hp = Math.min(player.max, player.hp + n);
  }
  function hurtPlayer(n) {
    if (state !== 'playing' || player.inv > 0) return;
    player.hp -= n;
    player.inv = 0.65;
    shake = 7;
    particlesAt(player.x, player.y, '#db7259', 10);
    play('hurt');
    if (player.hp <= 0) end();
    else if (player.hp < player.max * 0.25 && nearDeathCooldown <= 0) {
      // A close call slows time for a moment and leaves a chance to escape.
      nearDeathCooldown = 15;
      slowTime = 0.7;
      player.inv = 1;
      play('nearDeath');
    }
  }
  function startReload() {
    const w = weapons[weapon];
    if (!w.mag || player.reload > 0 || player.ammo[weapon] === w.mag) return;
    player.reload = reloadTime();
    play('reload');
  }
  function reloadTime() {
    return weapons[weapon].reload * Math.pow(0.85, player.perks.rate);
  }
  function updateReload(dt) {
    if (player.reload <= 0) return;
    player.reload -= dt;
    if (player.reload <= 0) {
      player.ammo[weapon] = weapons[weapon].mag;
      play('loaded');
    }
  }
  function dash() {
    if (player.dashCooldown > 0) return;
    const { dx, dy } = moveInput();
    player.dashAngle = dx || dy ? Math.atan2(dy, dx) : player.angle;
    player.dash = DASH.time;
    player.dashCooldown = dashCooldown();
    player.inv = Math.max(player.inv, DASH.time + 0.1);
    particlesAt(player.x, player.y, '#9ec4cf', 8);
    play('dash');
  }
  function dashCooldown() {
    return DASH.cooldown * Math.pow(0.75, player.perks.dash);
  }
  function moveInput() {
    return {
      dx: (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
      dy: (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0),
    };
  }
  function movePlayer(dt) {
    player.dash -= dt;
    player.dashCooldown -= dt;
    const { dx, dy } = moveInput(),
      len = Math.hypot(dx, dy) || 1,
      speed =
        145 * (1 + player.perks.speed * 0.1) * (inWater(player) ? 0.65 : 1) * (player.chill > 0 ? 0.6 : 1);
    let vx = (dx / len) * speed,
      vy = (dy / len) * speed;
    if (player.dash > 0) {
      vx = Math.cos(player.dashAngle) * DASH.speed;
      vy = Math.sin(player.dashAngle) * DASH.speed;
    }
    // Small steps keep a fast dash from passing through a wall.
    const steps = Math.ceil((Math.hypot(vx, vy) * dt) / 8);
    for (let i = 0; i < steps; i++) {
      player.x += (vx * dt) / steps;
      player.y += (vy * dt) / steps;
      keepInBounds(player, 12);
    }
    player.moving = Boolean(dx || dy);
    if (player.moving) player.step += dt * 11;
  }

  function waveStrength() {
    return (floor - 1) * 3 + wave - 1;
  }
  function enemyStats(type) {
    let n = waveStrength(),
      boss = type === 'boss',
      base = enemyTypes[type];
    // Health grows faster and faster, so no build stays strong enough forever.
    const speedLimit = Math.min(138, base.speed * 1.7),
      speed = Math.min(speedLimit, base.speed + n * (boss ? 1.5 : 2.6));
    return {
      hp: Math.round(
        base.hp *
          (1 + n * (boss ? 0.18 : 0.1) + n * n * (boss ? 0.012 : 0.006)) *
          (mutated('thick') ? 1.35 : 1),
      ),
      speed: Math.min(142, speed * (mutated('frenzy') ? 1.2 : 1)),
      // Early hits are softer, and reach full strength on floor 3.
      damage: Math.round(base.damage * Math.min(4, 1 + n * 0.09) * Math.min(1, 0.65 + n * 0.06)),
    };
  }
  function makeEnemy(type, x, y) {
    let stats = enemyStats(type);
    return {
      x,
      y,
      type,
      hp: stats.hp,
      max: stats.hp,
      speed: stats.speed,
      damage: stats.damage,
      r: enemyTypes[type].r,
      hit: 0,
      attack: 0,
      spawn: 0,
      special: rand(1, 2.5),
      windup: 0,
      lunge: 0,
      lungeAngle: 0,
      fuse: 0,
      rage: false,
      scald: 0,
      chill: 0,
      step: rand(0, 6),
    };
  }
  // New threats join one wave at a time, so each is met on its own first.
  function pickEnemyType() {
    const n = waveStrength(),
      odds = {
        // The more turrets you own, the more turret breakers show up.
        brute: n >= 3 ? Math.min(0.25, 0.05 + towers.length * 0.012) + (mutated('siege') ? 0.12 : 0) : 0,
        exploder: (n >= 4 ? 0.12 : 0) + (mutated('volatile') ? 0.15 : 0),
        spitter: n >= 5 ? 0.11 : 0,
        sprinter: n >= 2 ? Math.min(0.28, 0.12 + n * 0.015) : 0,
        fast: n >= 1 ? Math.min(0.3, 0.2 + floor * 0.04) : 0,
      };
    let roll = Math.random();
    for (const type in odds) {
      roll -= odds[type];
      if (roll < 0) return type;
    }
    return 'normal';
  }
  // Sides: 0 left, 1 right, 2 top, 3 bottom. along runs from 0 to 1.
  function sidePoint(side, along) {
    const x = arena.x + 16 + along * (arena.w - 32),
      y = arena.y + 16 + along * (arena.h - 32);
    if (side === 0) return { x: arena.x + 14, y };
    if (side === 1) return { x: arena.x + arena.w - 14, y };
    return side === 2 ? { x, y: arena.y + 14 } : { x, y: arena.y + arena.h - 14 };
  }
  function pickSpawnSide() {
    const sides = [0, 1, 2, 3].filter((side) => dist(sidePoint(side, 0.5), player) > 230);
    return sides[Math.floor(rand(0, sides.length))];
  }
  function spawnPack(size) {
    const side = pickSpawnSide(),
      along = rand(0.1, 0.9);
    for (let i = 0; i < size && spawnQueue > 0; i++) {
      spawnEnemy(pickEnemyType(), side, clamp(along + rand(-0.09, 0.09), 0, 1));
      spawnQueue--;
    }
  }
  function spawnEnemy(type, side, along) {
    let spot = sidePoint(side, along);
    // Slide along the wall until the spot is free and not on top of the player.
    for (let i = 0; i < 20 && (hitsWall(spot.x, spot.y, enemyTypes[type].r) || dist(spot, player) < 170); i++)
      spot = sidePoint(side, Math.random());
    enemies.push(makeEnemy(type, spot.x, spot.y));
    if (HINTS[type]) showHint(type);
  }
  function particlesAt(x, y, color, n = 6) {
    for (let i = 0; i < n; i++)
      particles.push({
        x,
        y,
        vx: rand(-110, 110),
        vy: rand(-110, 110),
        life: rand(0.2, 0.6),
        color,
        size: rand(2, 5),
      });
  }
  function upgradeCost() {
    const n = weaponLevels[weapon] - 1;
    return 45 + n * 25 + n * n * 5;
  }
  function lockedTool(tool) {
    if (unlocked(tool)) return false;
    const map = Math.floor(tool.unlock / 3) + 1;
    announce('UNLOCKS ON FLOOR ' + pad(map) + '  /  WAVE ' + pad((tool.unlock % 3) + 1), 1.5);
    return true;
  }
  function upgradeWeapon() {
    if (lockedTool(GUN_UPGRADE)) return;
    const cost = upgradeCost();
    if (player.scrap < cost) {
      announce('NOT ENOUGH SCRAP', 1.5);
      return;
    }
    player.scrap -= cost;
    weaponLevels[weapon]++;
    play('perk');
    announce(weapons[weapon].name + ' UPGRADED TO LV ' + weaponLevels[weapon], 1.7);
  }
  function fire() {
    let w = weapons[weapon],
      shotDamage = Math.round(
        w.damage *
          (1 + (weaponLevels[weapon] - 1) * 0.25) *
          (1 + player.perks.power * 0.2) *
          (1 + streakTier() * 0.1),
      );
    if (w.mag && player.reload > 0) return;
    if (w.mag && player.ammo[weapon] <= 0) {
      play('empty');
      startReload();
      return;
    }
    player.fire = w.rate * Math.pow(0.85, player.perks.rate);
    play(w.name.toLowerCase());
    let a = player.angle;
    if (weapon === 2) {
      player.swing = SWING_TIME;
      let hit = false;
      for (const e of enemies) {
        let d = dist(player, e),
          ang = Math.atan2(e.y - player.y, e.x - player.x),
          diff = Math.atan2(Math.sin(ang - a), Math.cos(ang - a));
        if (d < 68 + e.r && Math.abs(diff) < 0.85 && pathClear(player, e)) {
          damage(e, shotDamage, a);
          hit = true;
        }
      }
      for (const t of towers) {
        const off = Math.atan2(t.y - player.y, t.x - player.x) - a;
        if (t.hostile && dist(player, t) < 84 && Math.cos(off) > 0.65 && pathClear(player, t)) {
          hurtTurret(t, shotDamage);
          hit = true;
        }
      }
      particlesAt(player.x + Math.cos(a) * 39, player.y + Math.sin(a) * 39, '#e7d0a1', hit ? 8 : 3);
      return;
    }
    player.flash = 0.06;
    a += rand(weapon === 1 ? -0.1 : -0.025, weapon === 1 ? 0.1 : 0.025);
    bullets.push({
      x: player.x + Math.cos(a) * 20,
      y: player.y + Math.sin(a) * 20,
      vx: Math.cos(a) * w.speed,
      vy: Math.sin(a) * w.speed,
      damage: shotDamage,
      life: 1.2,
      color: w.color,
      friendly: true,
      pierce: player.perks.pierce,
      struck: [],
    });
    particlesAt(player.x + Math.cos(a) * 20, player.y + Math.sin(a) * 20, '#ffc374', 4);
    shake = Math.max(shake, 1.5);
    if (--player.ammo[weapon] === 0) startReload();
  }
  // byTurret kills pay less and do not feed the streak, so hiding behind turrets is never the best plan.
  function damage(e, n, a, { byTurret = false, push = 4 } = {}) {
    if (e.dead) return;
    // Bosses barely flinch, otherwise rapid fire pins them in place.
    const knockback = e.type === 'boss' ? Math.min(push, 0.5) : push;
    e.hp -= n;
    e.hit = 0.12;
    e.x += Math.cos(a) * knockback;
    e.y += Math.sin(a) * knockback;
    particlesAt(e.x, e.y, e.type === 'boss' ? '#dca278' : '#a2b579', 4);
    if (e.hp > 0) {
      play('hit');
      return;
    }
    e.dead = true;
    kills++;
    showHint('scrap');
    if (!byTurret) addToStreak();
    if (kills % 2 === 0) heal(player.perks.leech);
    play('kill');
    pickups.push({
      x: e.x,
      y: e.y,
      value: Math.round(
        enemyTypes[e.type].scrap *
          (1 + player.perks.scrap * 0.25) *
          (byTurret ? 0.7 : 1 + streakTier() * 0.25),
      ),
      life: 20,
    });
    decals.push({ x: e.x, y: e.y, r: rand(8, 18) });
    if (decals.length > 45) decals.shift();
    particlesAt(e.x, e.y, '#a5b57a', 12);
    shake = Math.max(shake, e.type === 'boss' ? 12 : 2);
    if (e.type === 'boss') freezeTime = 0.18;
    if (e.type === 'exploder') explode(e);
  }
  function explode(e) {
    play('explode');
    shake = 9;
    freezeTime = Math.max(freezeTime, 0.05);
    particlesAt(e.x, e.y, '#f0944d', 26);
    particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.25, color: '#ffbe78', ring: true });
    for (const other of enemies)
      if (!other.dead && dist(e, other) < BLAST.radius + other.r && pathClear(e, other))
        damage(other, e.damage * 3, Math.atan2(other.y - e.y, other.x - e.x));
    for (const t of towers)
      if (dist(e, t) < BLAST.radius + 10 && pathClear(e, t)) hurtTurret(t, e.damage * 2);
    if (dist(e, player) < BLAST.radius && pathClear(e, player)) hurtPlayer(e.damage);
  }

  function chase(e, a, speed, dt) {
    e.x += Math.cos(a) * speed * dt;
    e.y += Math.sin(a) * speed * dt;
  }
  function enemySpeed(e) {
    const speed = e.rage ? Math.min(e.speed * 1.6, 140) : e.speed;
    return speed * (inWater(e) ? 0.65 : 1) * (e.chill > 0 ? (e.type === 'boss' ? 0.8 : 0.5) : 1);
  }
  // Heads for the player, walking around walls when needed.
  function hunt(e, d, dt) {
    if (d > e.r + 12) chase(e, pathAngle(e), enemySpeed(e), dt);
  }
  function moveRunner(e, a, d, dt) {
    if (e.lunge > 0) {
      e.lunge -= dt;
      chase(e, e.lungeAngle, LUNGE.speed, dt);
      return;
    }
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) {
        e.lunge = LUNGE.time;
        e.lungeAngle = a;
        play('lunge');
      }
      return;
    }
    if (d < LUNGE.range && e.special <= 0 && pathClear(e, player, 6)) {
      e.windup = LUNGE.windup;
      e.special = rand(2.5, 4);
      return;
    }
    hunt(e, d, dt);
  }
  function moveSpitter(e, a, d, dt) {
    const sees = pathClear(e, player, 5);
    if (e.rage || d > 240 || !sees) hunt(e, d, dt);
    else if (d < 160) chase(e, a + Math.PI, enemySpeed(e), dt);
    if (sees && d < 340 && e.special <= 0) {
      e.special = rand(2, 3);
      play('spit');
      shootAcid(e, a, 210);
    }
  }
  function moveExploder(e, a, d, dt) {
    if (e.fuse > 0) {
      e.fuse -= dt;
      if (e.fuse <= 0) {
        e.dead = true;
        explode(e);
      }
      return;
    }
    if (d < BLAST.trigger && pathClear(e, player)) {
      e.fuse = BLAST.fuse;
      play('fuse');
      return;
    }
    hunt(e, d, dt);
  }
  // Each map's boss has its own attack: a charge, a ring of acid, or raising the dead.
  function moveBoss(e, a, d, dt) {
    const theme = currentMap().theme;
    if (e.lunge > 0) {
      e.lunge -= dt;
      chase(e, e.lungeAngle, 430, dt);
      return;
    }
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup > 0) return;
      if (theme === 'cells') {
        e.lunge = 0.65;
        e.lungeAngle = a;
        play('lunge');
      } else if (theme === 'drain') {
        play('spit');
        const count = Math.min(24, 11 + floor);
        for (let i = 0; i < count; i++) shootAcid(e, a + (i / count) * Math.PI * 2, 170);
      } else {
        play('rage');
        for (let i = 0; i < Math.min(8, 2 + floor / 3); i++) {
          const grave = decals.length ? decals[Math.floor(rand(0, decals.length))] : e;
          if (dist(grave, player) < 90) continue;
          enemies.push(makeEnemy('normal', grave.x + rand(-10, 10), grave.y + rand(-10, 10)));
          particlesAt(grave.x, grave.y, '#b7e06a', 14);
        }
      }
      return;
    }
    if (e.special <= 0 && d < 430 && (theme !== 'cells' || pathClear(e, player, 12))) {
      e.windup = 0.75;
      e.special = theme === 'boiler' ? 6.5 : 4.5;
      play('boss');
      return;
    }
    hunt(e, d, dt);
  }
  function shootAcid(e, a, speed) {
    bullets.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      damage: e.damage,
      life: 2.4,
      color: '#b7e06a',
      edge: '#4e6b2c',
      friendly: false,
    });
  }
  // The turret an enemy goes for, if any. Brutes want turrets; others only attack what is close.
  function turretTarget(e) {
    if (e.type === 'spitter' || e.lunge > 0 || e.windup > 0 || e.fuse > 0) return null;
    const brute = e.type === 'brute';
    let target = null,
      reach = brute ? Infinity : Math.min(105, dist(e, player));
    for (const t of towers) {
      if (t.hostile || dist(e, t) >= reach) continue;
      if (!brute && !pathClear(e, t)) continue;
      reach = dist(e, t);
      target = t;
    }
    return target;
  }
  function besiege(e, t, dt) {
    if (dist(e, t) > e.r + 17) {
      chase(e, pathAngle(e, t), enemySpeed(e), dt);
      return;
    }
    if (e.type === 'exploder') {
      e.fuse = BLAST.fuse;
      play('fuse');
    } else if (e.attack <= 0) {
      e.attack = 0.9;
      hurtTurret(t, e.damage);
    }
  }
  function moveEnemy(e, a, d, dt) {
    const turret = turretTarget(e);
    if (turret) besiege(e, turret, dt);
    else if (e.type === 'boss') moveBoss(e, a, d, dt);
    else if (e.type === 'fast') moveRunner(e, a, d, dt);
    else if (e.type === 'spitter') moveSpitter(e, a, d, dt);
    else if (e.type === 'exploder') moveExploder(e, a, d, dt);
    else hunt(e, d, dt);
  }
  function separateEnemies() {
    for (let i = 0; i < enemies.length; i++)
      for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i],
          b = enemies[j];
        if (a.dead || b.dead) continue;
        const d = dist(a, b),
          overlap = a.r + b.r - d;
        if (overlap <= 0) continue;
        const angle = d > 0 ? Math.atan2(b.y - a.y, b.x - a.x) : rand(0, Math.PI * 2);
        // Bosses shove others aside instead of being shoved.
        const shareA = a.type === 'boss' ? 0 : b.type === 'boss' ? 1 : 0.5;
        a.x -= Math.cos(angle) * overlap * shareA;
        a.y -= Math.sin(angle) * overlap * shareA;
        b.x += Math.cos(angle) * overlap * (1 - shareA);
        b.y += Math.sin(angle) * overlap * (1 - shareA);
      }
    for (const e of enemies) keepInBounds(e, wallRadius(e));
  }
  function updateBullets(dt) {
    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.x < arena.x || b.x > arena.x + arena.w || b.y < arena.y || b.y > arena.y + arena.h) b.life = 0;
      if (b.life > 0 && hitsWall(b.x, b.y, 2)) {
        b.life = 0;
        particlesAt(b.x, b.y, b.friendly ? '#d8c9a0' : '#b7e06a', 3);
      }
      if (b.life <= 0) continue;
      if (!b.friendly) {
        if (dist(b, player) < 15 && player.inv <= 0) {
          b.life = 0;
          hurtPlayer(b.damage);
          continue;
        }
        // Your turrets soak up shots, so they also work as cover.
        const shield = towers.find((t) => !t.hostile && dist(b, t) < 17);
        if (shield) {
          b.life = 0;
          hurtTurret(shield, b.damage);
        }
        continue;
      }
      const captured = towers.find((t) => t.hostile && dist(b, t) < 18);
      if (captured) {
        b.life = 0;
        hurtTurret(captured, b.damage);
        continue;
      }
      for (const e of enemies) {
        if (e.dead || b.struck.includes(e) || dist(b, e) >= e.r + 3) continue;
        damage(e, b.damage, Math.atan2(b.vy, b.vx), { byTurret: b.byTurret });
        b.struck.push(e);
        if (b.pierce-- <= 0) {
          b.life = 0;
          break;
        }
      }
    }
    bullets = bullets.filter((b) => b.life > 0);
  }
  function updateAmbience(dt) {
    growlTimer -= dt;
    if (growlTimer <= 0) {
      growlTimer = rand(2.5, 6);
      if (enemies.length) play('growl');
    }
    heartTimer -= dt;
    if (player.hp < player.max * 0.3 && heartTimer <= 0) {
      heartTimer = 0.4 + (player.hp / player.max) * 1.6;
      play('heart');
    }
  }

  function turretPrice(type) {
    const owned = towers.filter((t) => !t.hostile).length;
    return Math.round((TURRETS[type].cost * (1 + owned * 0.05)) / 5) * 5;
  }
  function turretTile(x, y) {
    const snap = (value, start) => start + (Math.floor((value - start) / TURRET_TILE) + 0.5) * TURRET_TILE;
    return { x: snap(x, arena.x), y: snap(y, arena.y) };
  }
  function canBuildAt({ x, y }) {
    return (
      x > arena.x + 14 &&
      x < arena.x + arena.w - 14 &&
      y > arena.y + 14 &&
      y < arena.y + arena.h - 14 &&
      dist({ x, y }, player) >= 24 &&
      !hitsWall(x, y, 13) &&
      !towers.some((t) => t.x === x && t.y === y)
    );
  }
  function resizeTurret(t) {
    const max = Math.round(
      TURRETS[t.type].hp * (1 + (t.level - 1) * 0.5) * (1 + player.perks.engineer * 0.2),
    );
    t.hp *= max / t.max;
    t.max = max;
  }
  function makeTurret(type, x, y) {
    const hp = TURRETS[type].hp,
      t = {
        x,
        y,
        type,
        level: 1,
        hp,
        max: hp,
        hostile: false,
        spent: 0,
        fire: 0,
        flash: 0,
        hit: 0,
        angle: -Math.PI / 2,
      };
    resizeTurret(t);
    return t;
  }
  function tryBuild(x, y, quiet) {
    const tile = turretTile(x, y),
      price = turretPrice(build);
    if (!canBuildAt(tile)) {
      if (!quiet) announce('CAN’T BUILD THERE', 1.2);
      return;
    }
    if (player.scrap < price) {
      if (!quiet) announce('NOT ENOUGH SCRAP', 1.2);
      return;
    }
    player.scrap -= price;
    const t = makeTurret(build, tile.x, tile.y);
    t.spent = price;
    towers.push(t);
    play('build');
    particlesAt(tile.x, tile.y, '#f1bc72', 6);
  }
  // Fills every tile the cursor crossed, so even a fast drag leaves no gaps.
  function buildAlong(from, to) {
    const steps = Math.ceil(dist(from, to) / (TURRET_TILE / 4));
    for (let i = 1; i <= steps; i++)
      tryBuild(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps, true);
  }
  function turretAtCursor() {
    return towers.find((t) => !t.hostile && Math.abs(t.x - mouse.x) < 17 && Math.abs(t.y - mouse.y) < 17);
  }
  function repairCost(t) {
    return Math.ceil((1 - t.hp / t.max) * t.spent * 0.4);
  }
  function turretUpgradeCost(t) {
    return Math.round((TURRETS[t.type].cost * 0.8 * t.level) / 5) * 5;
  }
  function sellValue(t) {
    return Math.floor(t.spent * 0.7 * (t.hp / t.max));
  }
  // One key does the useful thing: repair a damaged turret, otherwise upgrade it.
  function improveTurret() {
    const t = turretAtCursor();
    if (!t) {
      announce('POINT AT A TURRET FIRST', 1.2);
      return;
    }
    const repair = t.hp < t.max;
    if (!repair && t.level >= TURRET_MAX_LEVEL) {
      announce('TURRET IS MAX LEVEL', 1.2);
      return;
    }
    const cost = repair ? repairCost(t) : turretUpgradeCost(t);
    if (player.scrap < cost) {
      announce('NOT ENOUGH SCRAP', 1.2);
      return;
    }
    player.scrap -= cost;
    if (repair) t.hp = t.max;
    else {
      t.level++;
      t.spent += cost;
      resizeTurret(t);
    }
    play(repair ? 'build' : 'perk');
    particlesAt(t.x, t.y, repair ? '#9fe08a' : '#ffe08a', 10);
  }
  function sellTurret() {
    const t = turretAtCursor();
    if (!t) return;
    player.scrap += sellValue(t);
    towers = towers.filter((other) => other !== t);
    play('pickup');
    particlesAt(t.x, t.y, '#f2c65c', 10);
  }

  // Hired bots come in when a round is cleared. They repair turrets with the player's scrap,
  // fetch loose scrap, and leave when the next round starts.
  function botPrice() {
    return BOT.cost * (bots.length + 1);
  }
  function botsWelcome() {
    return (phase === 'break' || phase === 'boss') && enemies.length === 0;
  }
  function hireBot() {
    if (lockedTool(BOT)) return;
    if (bots.length >= BOT.max) {
      announce('ONLY ' + BOT.max + ' BOTS FOR HIRE', 1.2);
      return;
    }
    const price = botPrice();
    if (player.scrap < price) {
      announce('NOT ENOUGH SCRAP', 1.2);
      return;
    }
    player.scrap -= price;
    bots.push({ x: 0, y: 0, r: BOT.r, inside: false, step: 0, angle: 0, think: 0, owed: 0 });
    play('build');
    announce('REPAIR BOT HIRED  /  COMES BETWEEN ROUNDS', 2);
  }
  function enterRoom(b) {
    let door;
    do door = sidePoint(Math.floor(rand(0, 4)), rand(0.1, 0.9));
    while (hitsWall(door.x, door.y, b.r));
    Object.assign(b, door, { door, inside: true, goal: null, field: null, think: 0, owed: 0 });
  }
  // A turret needs work once it is clearly damaged; a bot that has started finishes the job.
  function needsRepair(b, t) {
    return !t.hostile && t.hp < t.max * (t === b.goal ? 1 : 0.9);
  }
  function pickBotGoal(b) {
    if (!botsWelcome()) return b.door;
    // Two bots never share a job.
    const free = (goal) => !bots.some((other) => other !== b && other.goal === goal);
    let goal = null,
      best = Infinity;
    if (player.scrap >= 1)
      for (const t of towers) {
        if (!needsRepair(b, t) || !free(t)) continue;
        // Badly damaged and close comes first. Sticking to the current job avoids running back and forth.
        const score = t.hp / t.max + dist(b, t) / 900 - (t === b.goal ? 0.3 : 0);
        if (score >= best) continue;
        best = score;
        goal = t;
      }
    if (goal) return goal;
    for (const p of pickups) {
      if (p.life <= 0 || !free(p) || hitsWall(p.x, p.y, 1)) continue;
      const score = dist(b, p) - (p === b.goal ? 40 : 0);
      if (score >= best) continue;
      best = score;
      goal = p;
    }
    return goal;
  }
  function moveBot(b, goal, dt) {
    b.angle = goal === player ? pathAngle(b) : pathAngle(b, goal, b.field);
    chase(b, b.angle, BOT.speed, dt);
    b.step += dt * 12;
    keepInBounds(b, b.r - 1);
  }
  function repairWithBot(b, t, dt) {
    const healed = Math.min(BOT.healRate * dt, t.max - t.hp);
    // Same price per health as repairing by hand. Fractions add up until a whole scrap is due.
    b.owed += (healed / t.max) * t.spent * 0.4;
    const due = Math.floor(b.owed);
    if (due > player.scrap) {
      b.owed = 0;
      b.think = 0;
      return;
    }
    player.scrap -= due;
    b.owed -= due;
    t.hp += healed;
    b.working = true;
    b.angle = Math.atan2(t.y - b.y, t.x - b.x);
    if (Math.random() < dt * 14) particlesAt(t.x, t.y, '#9fe8ff', 1);
    play('weld');
  }
  function updateBots(dt) {
    for (const b of bots) {
      if (!b.inside) {
        if (botsWelcome()) enterRoom(b);
        else continue;
      }
      b.think -= dt;
      b.working = false;
      const isTurret = towers.includes(b.goal);
      if (
        b.think <= 0 ||
        (isTurret ? !needsRepair(b, b.goal) : b.goal !== b.door && !pickups.includes(b.goal))
      ) {
        b.think = 0.35;
        b.goal = pickBotGoal(b);
        b.field = b.goal && !pathClear(b, b.goal, b.r - 2) ? buildField(b.r, [b.goal]) : null;
      }
      if (!b.goal) {
        if (dist(b, player) > 60) moveBot(b, player, dt);
      } else if (towers.includes(b.goal) && dist(b, b.goal) <= BOT.reach) repairWithBot(b, b.goal, dt);
      else moveBot(b, b.goal, dt);
      if (b.goal === b.door && dist(b, b.door) < 8) {
        b.inside = false;
        continue;
      }
      for (const p of pickups) if (p.life > 0 && dist(p, b) < 18) collect(p);
    }
  }

  // At zero health a turret changes sides instead of breaking.
  function hurtTurret(t, n) {
    t.hp -= n;
    // Blink with a gap, so a turret under constant attack does not stay solid white.
    if (t.hit < -0.25) t.hit = 0.08;
    play('clank');
    particlesAt(t.x, t.y, '#c9c2a8', 2);
    if (t.hp > 0) {
      if (!t.hostile && t.hp < t.max * 0.6) showHint('fix');
      return;
    }
    t.hostile = !t.hostile;
    if (t.hostile) showHint('captured');
    t.hp = t.max * (t.hostile ? 0.6 : 0.5);
    t.fire = 1.2;
    particlesAt(t.x, t.y, t.hostile ? '#ff5a3c' : '#9fe08a', 18);
    play(t.hostile ? 'capture' : 'perk');
    announce(TURRETS[t.type].name + (t.hostile ? ' CAPTURED  /  SHOOT IT BACK' : ' RECLAIMED'), 2);
  }
  function turretStats(t) {
    const base = TURRETS[t.type];
    return {
      damage: base.damage * (1 + (t.level - 1) * 0.4) * (1 + player.perks.engineer * 0.2),
      range: base.range * (1 + (t.level - 1) * 0.06),
    };
  }
  // Everything a turret may shoot at: zombies and captured turrets, or you and your turrets.
  function turretFoes(t) {
    if (t.hostile) return [player, ...towers.filter((other) => !other.hostile)];
    return [...enemies.filter((e) => !e.dead), ...towers.filter((other) => other.hostile)];
  }
  function strike(t, foe, n, options) {
    const a = Math.atan2(foe.y - t.y, foe.x - t.x);
    if (foe === player) hurtPlayer(Math.max(4, Math.round(n * 0.45)));
    else if (enemies.includes(foe)) damage(foe, n, a, { byTurret: true, ...options });
    else hurtTurret(foe, n * 0.6);
  }
  function updateTurrets(dt) {
    // A copy, because a turret can change sides in the middle of the loop.
    for (const t of [...towers]) {
      t.fire -= dt;
      t.flash -= dt;
      t.hit -= dt;
      const base = TURRETS[t.type],
        { damage: power, range } = turretStats(t),
        mortar = t.type === 5,
        foes = turretFoes(t).filter((foe) => dist(t, foe) < range);
      let target = null,
        nearest = Infinity;
      for (const foe of foes) {
        const d = dist(t, foe);
        if (d >= nearest || d < (base.minRange || 0) || (!mortar && !pathClear(t, foe))) continue;
        nearest = d;
        target = foe;
        // A captured turret always prefers you.
        if (foe === player) break;
      }
      if (!target) continue;
      t.angle = Math.atan2(target.y - t.y, target.x - t.x);
      if (t.fire > 0) continue;
      t.fire = base.rate;
      t.flash = 0.08;
      if (t.type === 1) {
        play('cannon');
        const speed = t.hostile ? 260 : 430;
        bullets.push({
          x: t.x,
          y: t.y,
          vx: Math.cos(t.angle) * speed,
          vy: Math.sin(t.angle) * speed,
          damage: t.hostile ? Math.max(4, Math.round(power * 0.45)) : power,
          life: 1,
          color: t.hostile ? '#ff6a4c' : '#f7bd78',
          edge: '#5c1f18',
          friendly: !t.hostile,
          byTurret: true,
          pierce: 0,
          struck: [],
        });
      } else if (t.type === 2) {
        play('laser');
        const dx = Math.cos(t.angle),
          dy = Math.sin(t.angle),
          reach = Math.min(range, rayToWall(t.x, t.y, dx, dy));
        // The beam goes through everything on its line.
        for (const foe of foes) {
          const along = (foe.x - t.x) * dx + (foe.y - t.y) * dy,
            aside = Math.abs((foe.x - t.x) * dy - (foe.y - t.y) * dx);
          if (along > 0 && along < reach + 8 && aside < (foe.r || 12) + 3) strike(t, foe, power);
        }
        particles.push({
          x: t.x,
          y: t.y,
          tx: t.x + dx * reach,
          ty: t.y + dy * reach,
          life: 0.13,
          color: t.hostile ? '#ff5a4c' : '#80e4df',
          beam: true,
        });
      } else if (t.type === 3) {
        play('flame');
        for (const foe of foes) {
          const off = Math.atan2(foe.y - t.y, foe.x - t.x) - t.angle;
          if (Math.cos(off) > 0.88 && pathClear(t, foe)) strike(t, foe, power, { push: 0 });
        }
        for (let i = 0; i < 3; i++) {
          const a = t.angle + rand(-0.35, 0.35),
            speed = rand(180, 330);
          particles.push({
            x: t.x + Math.cos(t.angle) * 18,
            y: t.y + Math.sin(t.angle) * 18,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            life: rand(0.2, 0.4),
            color: ['#ffd27a', '#ff9a3c', '#e8592c'][i],
            size: rand(4, 8),
          });
        }
      } else if (t.type === 4) {
        play('frost');
        for (const foe of foes) {
          if (!pathClear(t, foe)) continue;
          strike(t, foe, power, { push: 0 });
          foe.chill = 1.3;
        }
        particles.push({
          x: t.x,
          y: t.y,
          vx: 0,
          vy: 0,
          life: 0.25,
          color: '#a8d8ff',
          ring: true,
          radius: range,
        });
      } else {
        play('mortar');
        shells.push({
          x: t.x,
          y: t.y,
          tx: target.x,
          ty: target.y,
          time: 0,
          damage: power,
          hostile: t.hostile,
        });
      }
      if (state !== 'playing') return;
    }
    if (shells.length) updateShells(dt);
  }
  function updateShells(dt) {
    for (const shell of shells) {
      shell.time += dt;
      if (shell.time < SHELL.flight) continue;
      const spot = { x: shell.tx, y: shell.ty, hostile: shell.hostile };
      play('explode');
      shake = Math.max(shake, 4);
      particlesAt(spot.x, spot.y, '#f0944d', 14);
      particles.push({
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        life: 0.25,
        color: '#ffbe78',
        ring: true,
        radius: SHELL.radius,
      });
      for (const foe of turretFoes(spot))
        if (dist(spot, foe) < SHELL.radius + (foe.r || 0) / 2) strike(spot, foe, shell.damage);
    }
    shells = shells.filter((shell) => shell.time < SHELL.flight);
  }
  function collect(p) {
    play('pickup');
    player.scrap += p.value;
    p.life = 0;
    particlesAt(p.x, p.y, '#f2c65c', 4);
  }
  function update(dt) {
    if (state !== 'playing') return;
    timer += dt;
    messageTime -= dt;
    player.fire -= dt;
    player.flash -= dt;
    player.swing -= dt;
    player.inv -= dt;
    player.chill -= dt;
    updateReload(dt);
    movePlayer(dt);
    updateAmbience(dt);
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    if (mouse.down && !build && player.fire <= 0) fire();
    if (state !== 'playing') return;
    updateHints(dt);
    updateWave(dt);
    if (state !== 'playing') return;
    updateBlackout(dt);
    updateTension(dt);
    updateFields(dt);
    updateVents(dt);
    if (state !== 'playing') return;
    for (const e of enemies) {
      if (e.dead) continue;
      e.hit -= dt;
      e.attack -= dt;
      e.spawn -= dt;
      e.special -= dt;
      e.scald -= dt;
      e.chill -= dt;
      const from = { x: e.x, y: e.y };
      moveEnemy(e, Math.atan2(player.y - e.y, player.x - e.x), dist(player, e), dt);
      e.step += dist(from, e) * 0.2;
      if (state !== 'playing') return;
      if (e.dead) continue;
      if (e.type !== 'exploder' && dist(player, e) < e.r + 15 && e.attack <= 0) {
        e.attack = e.type === 'boss' ? 1.1 : 0.9;
        hurtPlayer(e.damage);
        if (state !== 'playing') return;
      }
      if (e.type === 'boss' && e.spawn <= 0) {
        e.spawn = 8;
        for (let i = 0; i < 2; i++) enemies.push(makeEnemy('fast', e.x + rand(-30, 30), e.y + rand(-30, 30)));
      }
    }
    separateEnemies();
    updateTurrets(dt);
    if (state !== 'playing') return;
    updateBullets(dt);
    if (state !== 'playing') return;
    enemies = enemies.filter((e) => !e.dead);
    for (const p of pickups) {
      p.life -= dt;
      if (dist(p, player) < 25 + player.perks.scrap * 25) collect(p);
    }
    updateBots(dt);
    pickups = pickups.filter((p) => p.life > 0);
    for (const p of particles) {
      p.life -= dt;
      if (!p.beam) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }
    particles = particles.filter((p) => p.life > 0).slice(-450);
  }
  function end() {
    music?.stop();
    state = 'end';
    build = 0;
    mouse.down = false;
    const record = saveBest();
    overlay.classList.remove('hidden');
    overlay.innerHTML = `<div class="intro"><div class="eyebrow">${record ? 'NEW RECORD' : 'END OF THE LINE'}</div><h2>THE BASEMENT<br><em>WON THIS TIME.</em></h2><p>You made it to floor ${pad(floor)}, wave ${pad(wave)}.<br>${kills} hostiles eliminated.</p><button id="restart">CLOCK IN AGAIN <span>→</span></button><div class="intro-foot">PRESS ENTER TO RESTART<br>${bestText()}</div></div>`;
    const restart = document.getElementById('restart');
    restart.before(loadout);
    restart.onclick = reset;
  }
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function text(s, x, y, size, color = '#e7e5d1', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
    ctx.textAlign = 'left';
  }
  // Each floor's static art is drawn once and reused, since it never changes during play.
  const floorArt = {};
  function newCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  // Repeatable pseudo-random number in 0..1, so a floor looks the same every time.
  function scatter(n) {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  }
  function floorSpot(n) {
    return {
      x: arena.x + 40 + scatter(n) * (arena.w - 80),
      y: arena.y + 50 + scatter(n + 50) * (arena.h - 100),
    };
  }
  function buildFloorArt(index) {
    const art = newCanvas(W, H),
      g = art.getContext('2d'),
      { theme, palette } = floors[index];
    const box = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const oval = (x, y, rx, ry, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, 7);
      g.fill();
    };
    box(0, 0, W, H, '#0b0e0d');
    g.save();
    g.beginPath();
    g.rect(arena.x, arena.y - 8, arena.w, arena.h + 8);
    g.clip();
    box(arena.x, arena.y, arena.w, arena.h, palette.grout);
    for (let y = arena.y; y < arena.y + arena.h; y += 32)
      for (let x = arena.x; x < arena.x + arena.w; x += 32) {
        const v = (x * 7 + y * 13) % 11;
        box(x, y, 31, 31, palette.tiles[v < 3 ? 0 : v < 6 ? 1 : 2]);
        box(x, y, 31, 1, palette.edge);
        if (v === 2) box(x + 5, y + 22, 9, 2, palette.grout);
        if (v === 4) {
          box(x + 20, y + 7, 2, 6, palette.grout);
          box(x + 22, y + 12, 5, 2, palette.grout);
        }
      }
    if (theme === 'cells')
      for (let i = 0; i < 9; i++) {
        const { x, y } = floorSpot(i + 1);
        for (let n = 0; n < 5; n++) box(x + n * 6, y, 2, 14, '#59656f');
        box(x - 2, y + 9, 32, 2, '#59656f');
      }
    if (theme === 'drain')
      for (const { x, y, r } of puddles) {
        oval(x, y, r, r * 0.55, '#24463d');
        oval(x, y, r * 0.86, r * 0.44, '#2f5b4d');
        oval(x - r * 0.25, y - r * 0.15, r * 0.3, r * 0.07, '#6fa088');
      }
    if (theme === 'boiler')
      for (let i = 0; i < 10; i++) {
        let { x, y } = floorSpot(i + 90);
        for (let n = 0; n < 7; n++) {
          box(x, y, 7, 3, '#7c3320');
          box(x + 1, y + 1, 5, 1, '#f08a3c');
          x += 6;
          y += scatter(i * 9 + n) > 0.5 ? 3 : -3;
        }
      }
    for (const [x, y, w, h] of floors[index].water) {
      box(x, y, w, h, '#1c3f38');
      for (let i = 0; i < (w * h) / 900; i++)
        box(
          x + scatter(i + x) * (w - 22),
          y + scatter(i + y + 70) * (h - 3),
          8 + scatter(i) * 12,
          2,
          i % 3 ? '#2c5e50' : '#4d8872',
        );
    }
    for (const [x, y] of floors[index].vents) {
      oval(x, y, 23, 17, '#1b100c');
      for (let i = -2; i <= 2; i++) box(x - 17, y + i * 6 - 1, 34, 3, '#8a6550');
    }
    for (const [x, y, w, h] of floors[index].walls) {
      box(x + 5, y + 7, w, h, '#00000070');
      box(x - 1, y - 1, w + 2, h + 2, '#0a0e0c');
      box(x, y, w, h, palette.trim);
      box(x + 3, y + 3, w - 6, h - 15, palette.wall);
      box(x, y, w, 2, palette.light);
      box(x, y + h - 11, w, 11, '#0f1413');
      if (theme === 'cells') for (let i = 3; i < w - 2; i += 7) box(x + i, y + h - 11, 2, 11, palette.light);
      if (theme === 'drain') for (let i = 0; i < w; i += 12) box(x + i, y + h - 9, 10, 4, palette.trim);
      if (theme === 'boiler') {
        for (let i = 10; i < w - 20; i += 24) {
          box(x + i, y + h - 9, 14, 7, '#e8692c');
          box(x + i + 2, y + h - 6, 10, 3, '#ffc15e');
        }
        for (let i = 6; i < w; i += 14) box(x + i, y + 6, 3, 3, palette.light);
      }
    }
    // Back wall and its fittings stay inside the strip the player cannot reach.
    box(arena.x, arena.y - 8, arena.w, 20, palette.wall);
    box(arena.x, arena.y + 11, arena.w, 2, palette.trim);
    for (let x = 60; x < 920; x += 108) {
      if (theme === 'cells') {
        box(x, 63, 52, 17, '#0d1115');
        for (let i = 0; i < 8; i++) box(x + 2 + i * 7, 63, 2, 17, palette.light);
      } else if (theme === 'drain') {
        box(x - 40, 67, 108, 7, palette.trim);
        box(x - 40, 68, 108, 2, palette.light);
        box(x + 10, 64, 8, 13, palette.light);
      } else {
        box(x, 63, 46, 17, '#1b100c');
        box(x + 4, 66, 38, 12, '#e8692c');
        box(x + 8, 71, 30, 7, '#ffc15e');
        for (let i = 0; i < 5; i++) box(x + 7 + i * 8, 65, 3, 14, '#1b100c');
      }
    }
    box(arena.x, arena.y, 5, arena.h, palette.wall);
    box(arena.x + arena.w - 5, arena.y, 5, arena.h, palette.wall);
    box(arena.x, arena.y + arena.h - 8, arena.w, 8, palette.wall);
    box(arena.x, arena.y + arena.h - 9, arena.w, 1, palette.trim);
    for (let x = 105; x < 900; x += 250) {
      box(x, arena.y + arena.h - 19, 45, 9, '#12171a');
      for (let i = 0; i < 5; i++) box(x + 2 + i * 9, arena.y + arena.h - 18, 4, 7, palette.trim);
    }
    g.restore();
    return art;
  }
  function drawFloor() {
    ctx.drawImage((floorArt[currentMap().theme] ??= buildFloorArt((floor - 1) % floors.length)), 0, 0);
    ctx.fillStyle = currentMap().palette.stain;
    for (const d of decals) {
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, 7);
      ctx.fill();
      ctx.fillRect(d.x + d.r * 0.8, d.y - d.r * 0.5, 4, 3);
      ctx.fillRect(d.x - d.r * 1.2, d.y + d.r * 0.3, 5, 4);
    }
    if (currentMap().theme === 'drain') drawRipples();
  }
  function drawRipples() {
    ctx.strokeStyle = '#a5d6bc';
    ctx.lineWidth = 1;
    puddles.forEach((p, i) => {
      const t = (last / 1800 + i * 0.37) % 1;
      ctx.globalAlpha = (1 - t) * 0.6;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r * 0.7 * t, p.r * 0.36 * t, 0, 0, 7);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  function drawEmbers() {
    for (let i = 0; i < 22; i++) {
      const t = (last / (3500 + scatter(i) * 3000) + scatter(i + 30)) % 1;
      const x = arena.x + 20 + scatter(i + 60) * (arena.w - 40) + Math.sin(last / 600 + i) * 10;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
      rect(x, arena.y + arena.h - 15 - t * (arena.h - 40), 2, 2, '#ffa14d');
    }
    ctx.globalAlpha = 1;
  }

  // Characters are lists of [x, y, width, height, color] blocks. Drawing every block enlarged
  // first gives the whole figure one dark outline.
  function drawParts(parts) {
    for (const [x, y, w, h] of parts) rect(x - 1, y - 1, w + 2, h + 2, '#0a0e0c');
    for (const [x, y, w, h, c] of parts) rect(x, y, w, h, c);
  }
  function drawShadow(x, y, r) {
    ctx.fillStyle = '#00000066';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.45, 0, 0, 7);
    ctx.fill();
  }
  function enemyScale(e) {
    return e.type === 'boss' ? 1.8 : e.type === 'brute' ? 1.3 : e.type === 'sprinter' ? 0.85 : 1;
  }
  // Runs draw() inside the enemy's current walking pose, so body and glowing eyes stay aligned.
  function posed(e, draw) {
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.scale(enemyScale(e), enemyScale(e));
    if (e.windup > 0 || e.fuse > 0) ctx.translate(Math.sin(last / 18), 0);
    ctx.rotate(Math.sin(e.step) * 0.09);
    ctx.translate(0, -Math.abs(Math.sin(e.step)) * 1.5);
    draw();
    ctx.restore();
  }
  function lookOffset(e) {
    return player ? Math.round(clamp((player.x - e.x) / 60, -1, 1) * 2) : 0;
  }
  function drawEnemy(e) {
    const s = enemyScale(e),
      swing = Math.sin(e.step),
      stride = Math.round(swing * 3),
      look = lookOffset(e);
    drawShadow(e.x, e.y + 14 * s, 13 * s);
    let skin = e.hit > 0 ? '#fff1c8' : '#a8b689',
      c = e.hit > 0 ? '#f1e4be' : enemyTypes[e.type].color;
    if ((e.windup > 0 || e.fuse > 0) && Math.floor(timer * 14) % 2) c = '#ffe2a0';
    else if (e.chill > 0 && e.hit <= 0) c = '#8fb8d8';
    const parts = [
      [-8, 9, 6, 6 + Math.min(0, stride), '#303d30'],
      [2, 9, 6, 6 - Math.max(0, stride), '#303d30'],
      [-10, -8, 20, 18, c],
      // Arms reach out while a runner is in the air.
      [-13, (e.lunge > 0 ? -9 : -3) + stride, 5, 13, c],
      [8, (e.lunge > 0 ? -9 : -3) - stride, 5, 13, c],
      [-13, (e.lunge > 0 ? -11 : 9) + stride, 5, 3, skin],
      [8, (e.lunge > 0 ? -11 : 9) - stride, 5, 3, skin],
      [-8, -14, 16, 13, skin],
      [-7 + look, -9, 4, 3, '#4a1f1a'],
      [3 + look, -9, 4, 3, '#4a1f1a'],
    ];
    if (e.type === 'exploder') parts.push([-12, -3, 24, 12, c]);
    if (e.type === 'brute')
      parts.push([-13, -10, 26, 8, '#46545e'], [-9, -16, 18, 5, '#d9a441'], [-11, -12, 22, 2, '#d9a441']);
    if (e.type === 'boss') parts.push([-10, -16, 20, 4, '#483b34'], [-6, -20, 12, 4, '#6d5040']);
    posed(e, () => drawParts(parts));
  }
  // The parts of an enemy that shine through the dark.
  function drawEnemyGlow(e) {
    const look = lookOffset(e);
    posed(e, () => {
      const size = e.rage ? 14 : 8,
        strength = e.rage ? 0.75 : 0.32;
      glow(-5 + look, -7, size, '#ff5a3c', strength);
      glow(5 + look, -7, size, '#ff5a3c', strength);
      rect(-7 + look, -9, 4, 3, '#ff7a5c');
      rect(3 + look, -9, 4, 3, '#ff7a5c');
      if (e.type === 'spitter') rect(-4, -5, 8, 4, '#b7e06a');
      if (e.type === 'exploder') {
        const pulse = 0.7 + Math.sin(last / 160) * 0.3;
        glow(0, 2, 17, '#ff9a3c', 0.5 * pulse);
        rect(-7, -1, 5, 5, '#ffc36b');
        rect(3, 2, 4, 4, '#ffc36b');
      }
    });
  }
  function drawHealthBar(e) {
    const boss = e.type === 'boss';
    if (e.hp >= e.max && !boss) return;
    const width = boss ? 64 : 28,
      x = e.x - width / 2,
      y = e.y - (boss ? 48 : 25);
    rect(x - 1, y - 1, width + 2, 6, '#0a0e0c');
    rect(x, y, width * Math.max(0, e.hp / e.max), 4, boss ? '#e57c58' : '#bdc884');
  }
  function drawWeapon() {
    const swing = weapon === 2 && player.swing > 0 ? 1.1 - (player.swing / SWING_TIME) * 2.2 : 0,
      kick = player.flash > 0 ? -4 : 0;
    ctx.save();
    ctx.rotate(player.angle + swing);
    if (weapon === 0)
      drawParts([
        [6 + kick, -3, 15, 5, '#4a5358'],
        [18 + kick, -2, 4, 3, '#9da999'],
      ]);
    else if (weapon === 1)
      drawParts([
        [4 + kick, -4, 20, 7, '#3b4347'],
        [11 + kick, 3, 4, 7, '#2b3235'],
        [22 + kick, -2, 6, 3, '#9da999'],
      ]);
    else
      drawParts([
        [6, -2, 10, 4, '#8a653c'],
        [16, -4, 17, 7, '#d6b17b'],
      ]);
    ctx.restore();
  }
  function drawPlayer() {
    const swing = player.moving ? Math.sin(player.step) : 0,
      stride = Math.round(swing * 4),
      look = Math.round(Math.cos(player.angle) * 2),
      hurt = player.inv > 0 && Math.floor(last / 60) % 2;
    drawShadow(player.x, player.y + 15, 13);
    ctx.save();
    ctx.translate(Math.round(player.x), Math.round(player.y - Math.abs(swing) * 1.5));
    const aimingUp = Math.sin(player.angle) < 0;
    if (aimingUp) drawWeapon();
    drawParts([
      [-7, 11, 6, 6 + Math.min(0, stride), '#1f2f38'],
      [1, 11, 6, 6 - Math.max(0, stride), '#1f2f38'],
      [-9, -7, 18, 18, hurt ? '#ead6a2' : '#4f7f92'],
      [-9, 7, 18, 3, '#22333b'],
      [-12, -4 + stride / 2, 4, 11, '#d7ad82'],
      [8, -4 - stride / 2, 4, 11, '#d7ad82'],
      [-7, -12, 14, 11, '#dcba8d'],
      [-9, -14, 18, 5, '#2c4c59'],
      [-6, -18, 12, 4, '#6b9aa7'],
      [-2 + look, -14, 4, 4, '#f0cf6f'],
      [-4 + look, -8, 2, 3, '#2a221c'],
      [3 + look, -8, 2, 3, '#2a221c'],
    ]);
    if (!aimingUp) drawWeapon();
    ctx.restore();
  }
  function drawTurret(t) {
    const base = TURRETS[t.type],
      kick = t.flash > 0 ? -4 : 0,
      body = t.hit > 0 ? '#fff1c8' : t.hostile ? '#8c2f26' : base.color,
      barrel = t.hostile ? '#e0705c' : base.barrel;
    drawShadow(t.x, t.y + 12, 17);
    ctx.save();
    ctx.translate(t.x, t.y);
    drawParts([
      [-14, -14, 28, 28, t.hostile ? '#3a1a17' : '#2c3a36'],
      [-10, -10, 20, 20, body],
    ]);
    if (t.type === 4) {
      drawParts([
        [-3, -12, 6, 24, barrel],
        [-12, -3, 24, 6, barrel],
      ]);
    } else if (t.type === 5) {
      drawParts([
        [-8, -8 + kick / 2, 16, 14, barrel],
        [-5, -5 + kick / 2, 10, 8, '#171d18'],
      ]);
    } else {
      ctx.rotate(t.angle);
      if (t.type === 3)
        drawParts([
          [kick / 2, -6, 14, 12, '#5c3226'],
          [12 + kick / 2, -4, 9, 8, barrel],
        ]);
      else drawParts([[kick, t.type === 2 ? -3 : -4, 21, t.type === 2 ? 6 : 8, barrel]]);
    }
    ctx.restore();
    if (t.type < 3) rect(t.x - 4, t.y - 4, 8, 8, '#34423a');
    for (let i = 0; i < t.level; i++) rect(t.x - 12 + i * 5, t.y + 10, 4, 3, '#ffd86b');
  }
  function drawBot(b) {
    const body = '#d9b45a',
      look = Math.round(Math.cos(b.angle) * 3),
      tread = Math.floor(b.step) % 2,
      arm = b.working ? Math.round(Math.sin(last / 40) * 2) : 0,
      side = Math.cos(b.angle) < 0 ? -1 : 1;
    drawShadow(b.x, b.y + 10, 12);
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    drawParts([
      [-10, 5, 20, 6, '#2b3235'],
      [-8 + tread * 2, 7, 3, 2, '#77837c'],
      [2 + tread * 2, 7, 3, 2, '#77837c'],
      [side > 0 ? 8 : -14, -2 + arm, 6, 4, '#9da999'],
      [-8, -7, 16, 12, body],
      [-5, -5, 10, 5, '#1b2a2c'],
      [-1, -13, 2, 6, '#77837c'],
    ]);
    ctx.restore();
    rect(b.x - 2 + look, b.y - 4, 4, 3, '#7ff0e0');
  }
  // Drawn above the darkness, so you can always find your bots.
  function drawBotStatus(b) {
    const blink = b.working ? Math.sin(last / 60) > 0 : Math.sin(last / 400) > 0;
    rect(b.x - 2, b.y - 16, 4, 4, blink ? '#7ff0e0' : '#2f6b66');
    if (b.working && b.goal) {
      ctx.globalAlpha = 0.4 + Math.random() * 0.4;
      ctx.strokeStyle = '#9fe8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo((b.x + b.goal.x) / 2 + rand(-4, 4), (b.y + b.goal.y) / 2 + rand(-4, 4));
      ctx.lineTo(b.goal.x, b.goal.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  function drawTurretStatus(t) {
    if (t.hostile) {
      const blink = Math.sin(last / 130) > 0 ? '#ff5a3c' : '#a32c1e';
      rect(t.x - 2, t.y - 32, 4, 8, blink);
      rect(t.x - 2, t.y - 22, 4, 3, blink);
    }
    if (t.hp >= t.max && !t.hostile) return;
    rect(t.x - 15, t.y - 19, 30, 5, '#0a0e0c');
    rect(t.x - 14, t.y - 18, 28 * clamp(t.hp / t.max, 0, 1), 3, t.hostile ? '#ff5a3c' : '#8fd18a');
  }
  function drawShell(shell) {
    const k = shell.time / SHELL.flight,
      x = shell.x + (shell.tx - shell.x) * k,
      y = shell.y + (shell.ty - shell.y) * k;
    ctx.strokeStyle = shell.hostile ? '#ff5a3c' : '#ffd27a';
    ctx.globalAlpha = 0.25 + k * 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      shell.tx,
      shell.ty,
      SHELL.radius * (1 - k * 0.4),
      SHELL.radius * 0.6 * (1 - k * 0.4),
      0,
      0,
      7,
    );
    ctx.stroke();
    ctx.globalAlpha = 1;
    rect(x - 4, y - 4 - Math.sin(k * Math.PI) * 90, 8, 8, '#ffe0a0');
  }
  function drawRange(x, y, r, color) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawBuildHelp() {
    if (state !== 'playing') return;
    const hovered = turretAtCursor();
    if (hovered) {
      drawRange(hovered.x, hovered.y, turretStats(hovered).range, '#ffd86b');
      const damaged = hovered.hp < hovered.max,
        action = damaged
          ? 'F  REPAIR ' + repairCost(hovered)
          : hovered.level >= TURRET_MAX_LEVEL
            ? 'MAX LEVEL'
            : 'F  UPGRADE ' + turretUpgradeCost(hovered),
        x = clamp(hovered.x, 110, W - 110),
        y = hovered.y > 140 ? hovered.y - 66 : hovered.y + 26;
      rect(x - 85, y, 170, 36, '#141b16ee');
      text(TURRETS[hovered.type].name + ' LV ' + hovered.level, x, y + 14, 11, '#f0ebd6', 'center');
      text(action + '   X  SELL ' + sellValue(hovered), x, y + 28, 10, '#f5c27e', 'center');
    }
    if (!build) return;
    const tile = turretTile(mouse.x, mouse.y);
    if (!hovered) {
      const color = canBuildAt(tile) && player.scrap >= turretPrice(build) ? '#9fe08a' : '#ff5a3c';
      ctx.globalAlpha = 0.4;
      rect(tile.x - 16, tile.y - 16, 32, 32, color);
      ctx.globalAlpha = 1;
      drawRange(tile.x, tile.y, TURRETS[build].range, color);
    }
    text('HOLD AND DRAG TO BUILD  ·  RIGHT CLICK OR ESC TO STOP', W / 2, 541, 12, '#f3d09a', 'center');
  }

  // Lighting: a dark sheet covers the room, every light rubs a hole in it, then adds its own color.
  const LIGHT_SCALE = 0.5,
    CONE_RANGE = 430,
    glowSprites = {};
  let lightLayer = null,
    coneSprite = null,
    vignette = null,
    redEdge = null;
  function glowSprite(color) {
    if (glowSprites[color]) return glowSprites[color];
    const sprite = newCanvas(128, 128),
      g = sprite.getContext('2d'),
      fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, color);
    fade.addColorStop(0.45, color + '8c');
    fade.addColorStop(1, color + '00');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    return (glowSprites[color] = sprite);
  }
  function glow(x, y, r, color, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function buildLightSprites() {
    lightLayer = newCanvas(W * LIGHT_SCALE, H * LIGHT_SCALE);
    // Stacked wedges, each a little wider, give the flashlight beam soft sides.
    coneSprite = newCanvas(CONE_RANGE, CONE_RANGE);
    let g = coneSprite.getContext('2d');
    const beam = g.createRadialGradient(0, CONE_RANGE / 2, 0, 0, CONE_RANGE / 2, CONE_RANGE);
    beam.addColorStop(0, '#fff3d6');
    beam.addColorStop(0.5, '#fff3d6b0');
    beam.addColorStop(1, '#fff3d600');
    g.fillStyle = beam;
    g.globalAlpha = 0.17;
    for (let i = 0; i < 12; i++) {
      const half = 0.2 + i * 0.022;
      g.beginPath();
      g.moveTo(0, CONE_RANGE / 2);
      g.arc(0, CONE_RANGE / 2, CONE_RANGE, -half, half);
      g.fill();
    }
    redEdge = newCanvas(W, H);
    g = redEdge.getContext('2d');
    const red = g.createRadialGradient(W / 2, H / 2, 230, W / 2, H / 2, 560);
    red.addColorStop(0, '#c0201000');
    red.addColorStop(1, '#c02010ff');
    g.fillStyle = red;
    g.fillRect(0, 0, W, H);
    vignette = newCanvas(W, H);
    g = vignette.getContext('2d');
    const edge = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 580);
    edge.addColorStop(0, '#00000000');
    edge.addColorStop(1, '#000000b0');
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
  }
  // power: how much darkness the light removes. tint: how strongly it colors the scene.
  function collectLights() {
    const lights = [],
      add = (x, y, r, color, power, tint) => lights.push({ x, y, r, color, power, tint });
    const { lamps, palette } = currentMap();
    const lit = lampPower();
    lamps.forEach(([x, y], i) => {
      const flicker = lit * 0.92 + Math.sin(last / 90 + i * 5) * 0.03 + Math.sin(last / 730 + i * 2) * 0.05;
      add(x, y, 185, palette.lamp, 0.8 * flicker, 0.17 * flicker);
    });
    if (player) {
      add(player.x, player.y, 105, '#ffe9c4', 0.75, 0.04);
      if (player.flash > 0) {
        // The Uzi fires so fast that a full-strength flash would strobe the screen.
        const strength = weapon === 1 ? 0.4 : 1;
        add(
          player.x + Math.cos(player.angle) * 26,
          player.y + Math.sin(player.angle) * 26,
          120,
          '#ffc46b',
          0.6 * strength,
          0.32 * strength,
        );
      }
    }
    currentMap().vents.forEach(([x, y], i) => {
      if (ventState(i) === 'warn') add(x, y, 62, '#ff5a2c', 0.8, 0.5);
      if (ventState(i) === 'burst') add(x, y, 85, '#ffe0c0', 0.8, 0.3);
    });
    // Many turrets share the glow, or a big group firing together would flash the whole screen.
    const share = Math.min(1, 4 / towers.length);
    for (const t of towers) {
      const firing = t.flash > 0,
        tint = t.hostile ? 0.4 : (firing ? 0.28 : 0.12) * share;
      add(t.x, t.y, firing ? 58 + 42 * share : 58, t.hostile ? '#ff4a34' : TURRETS[t.type].light, 0.55, tint);
    }
    for (const b of bots)
      if (b.inside) add(b.x, b.y, b.working ? 60 : 42, '#7ff0e0', 0.55, b.working ? 0.25 : 0.1);
    for (const shell of shells) add(shell.tx, shell.ty, 50, shell.hostile ? '#ff4a34' : '#ffd27a', 0.5, 0.2);
    for (const p of pickups) add(p.x, p.y, 28, '#ffcb5c', 0.6, 0.35);
    for (const b of bullets)
      if (b.friendly) add(b.x, b.y, 24, b.color, 0.4, 0.3);
      else add(b.x, b.y, 42, b.color, 0.65, 0.4);
    for (const p of particles) {
      if (p.ring) add(p.x, p.y, 210, '#ff9447', p.life / 0.25, (0.6 * p.life) / 0.25);
      if (p.beam) {
        add(p.tx, p.ty, 75, p.color, 0.7, 0.4);
        add((p.x + p.tx) / 2, (p.y + p.ty) / 2, 90, p.color, 0.4, 0.2);
      }
    }
    for (const e of enemies) {
      if (e.windup > 0 || e.fuse > 0) add(e.x, e.y, 58, '#ffc46b', 0.8, 0.35);
      else if (e.hit > 0) add(e.x, e.y, 40, '#fff0cc', 0.6, 0.12);
      else if (e.type === 'boss') add(e.x, e.y, 75, '#ff7a4d', 0.5, 0.1);
    }
    return lights;
  }
  // The flashlight stops at walls, so zombies can hide behind them.
  function clipToSight(g) {
    g.beginPath();
    g.moveTo(player.x, player.y);
    for (let i = 0; i <= 60; i++) {
      const a = player.angle - 0.5 + i / 60,
        dx = Math.cos(a),
        dy = Math.sin(a),
        reach = Math.min(CONE_RANGE, rayToWall(player.x, player.y, dx, dy) + 14);
      g.lineTo(player.x + dx * reach, player.y + dy * reach);
    }
    g.clip();
  }
  function drawCone(g, alpha) {
    g.save();
    clipToSight(g);
    g.globalAlpha = alpha;
    g.translate(player.x, player.y);
    g.rotate(player.angle);
    g.drawImage(coneSprite, 0, -CONE_RANGE / 2);
    g.restore();
  }
  function drawLighting() {
    if (!lightLayer) buildLightSprites();
    const lights = collectLights(),
      g = lightLayer.getContext('2d');
    g.setTransform(LIGHT_SCALE, 0, 0, LIGHT_SCALE, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);
    g.fillStyle = currentMap().palette.dark;
    g.fillRect(0, 0, W, H);
    // In a blackout the room goes almost fully black.
    g.globalAlpha = (1 - lampPower()) * 0.6;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      g.globalAlpha = clamp(l.power, 0, 1);
      g.drawImage(glowSprite('#ffffff'), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    if (player) drawCone(g, 0.95);
    ctx.drawImage(lightLayer, 0, 0, W, H);
    for (const l of lights) glow(l.x, l.y, l.r, l.color, l.tint);
    if (player) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawCone(ctx, 0.1);
      ctx.restore();
    }
    ctx.drawImage(vignette, 0, 0);
  }
  function drawParticle(p) {
    if (p.beam) {
      for (const [width, color] of [
        [8, p.color + '55'],
        [3, p.color],
        [1, '#ffffff'],
      ]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.tx, p.ty);
        ctx.stroke();
      }
    } else if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (p.radius || BLAST.radius) * (1 - (p.life / 0.25) * 0.6), 0, 7);
      ctx.stroke();
    } else rect(p.x, p.y, p.size, p.size, p.color);
  }
  function drawDanger() {
    if (player.reload > 0 && weapons[weapon].mag) {
      const done = 1 - player.reload / reloadTime();
      rect(player.x - 17, player.y - 31, 34, 6, '#0a0e0c');
      rect(player.x - 16, player.y - 30, 32 * clamp(done, 0, 1), 4, '#f5c27e');
    }
    const low = player.hp < player.max * 0.3,
      hurt = clamp((player.inv - 0.4) * 2, 0, 0.5);
    ctx.globalAlpha = Math.max(hurt, low ? 0.42 + Math.sin(last / 170) * 0.16 : 0);
    if (ctx.globalAlpha > 0) ctx.drawImage(redEdge, 0, 0);
    ctx.globalAlpha = 1;
  }
  function drawStreak() {
    if (streak < 2) return;
    const tier = streakTier(),
      color = ['#d4d7c3', '#f2c66e', '#f5a04c', '#ef7440', '#ff4d38'][tier];
    text(streak + ' KILL STREAK', 915, 92, 14, color, 'right');
    if (tier) text('SCRAP +' + tier * 25 + '%  DAMAGE +' + tier * 10 + '%', 915, 122, 10, color, 'right');
    rect(795, 99, 120, 5, '#0a0e0c');
    const width = 120 * clamp(streakTimer / STREAK_TIME, 0, 1);
    rect(915 - width, 99, width, 5, color);
  }
  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));
    drawFloor();
    for (const p of pickups) {
      rect(p.x - 6, p.y - 6, 12, 12, '#0a0e0c');
      rect(p.x - 5, p.y - 5, 10, 10, '#b67e3e');
      rect(p.x - 3, p.y - 3, 6, 6, '#f2c66e');
      rect(p.x - 1, p.y - 4, 2, 8, '#fff0ab');
    }
    for (const t of towers) drawTurret(t);
    // Lower on screen means closer to the viewer, so draw from top to bottom.
    const figures = player ? [...enemies, ...bots.filter((b) => b.inside), player] : [...enemies];
    figures.sort((a, b) => a.y - b.y);
    for (const f of figures) f === player ? drawPlayer() : bots.includes(f) ? drawBot(f) : drawEnemy(f);
    drawLighting();
    for (const e of enemies) drawEnemyGlow(e);
    for (const e of enemies) drawHealthBar(e);
    for (const t of towers) drawTurretStatus(t);
    for (const b of bots) if (b.inside) drawBotStatus(b);
    for (const shell of shells) drawShell(shell);
    if (currentMap().theme === 'boiler') drawEmbers();
    for (const b of bullets) {
      if (b.friendly) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        rect(-9, -1, 9, 2, b.color + '88');
        rect(-3, -2, 7, 4, b.color);
        ctx.restore();
      } else {
        rect(b.x - 6, b.y - 6, 12, 12, b.edge);
        rect(b.x - 4, b.y - 4, 8, 8, b.color);
      }
    }
    for (const p of particles) drawParticle(p);
    if (player) drawDanger();
    if (player) drawBuildHelp();
    ctx.restore();
    if (!player) return;
    rect(0, 0, W, 62, '#1b241e');
    rect(0, 60, W, 2, '#59634e');
    text('✚', 22, 28, 18, '#e48b71');
    text('HEALTH', 45, 20, 10, '#9ea897');
    rect(45, 28, 125, 9, '#354136');
    rect(45, 28, 125 * Math.max(0, player.hp / player.max), 9, '#d77b65');
    text(Math.max(0, Math.ceil(player.hp)) + ' / ' + player.max, 178, 37, 11, '#dddcc4');
    let dashReady = 1 - clamp(player.dashCooldown / dashCooldown(), 0, 1);
    rect(45, 44, 125, 5, '#354136');
    rect(45, 44, 125 * dashReady, 5, dashReady === 1 ? '#8fc9d6' : '#557680');
    text('DASH', 178, 51, 9, dashReady === 1 ? '#8fc9d6' : '#7d8a80');
    text('FLOOR ' + pad(floor), 300, 22, 11, '#e3a65e');
    if (mutations.length) text(mutations.map((m) => m.name).join(' + '), 300, 53, 9, '#ff7a5c');
    text(currentMap().name, 300, 40, 13, '#e8e4d1');
    text(
      phase === 'bossfight'
        ? 'BOSS FIGHT'
        : phase === 'break' || phase === 'boss'
          ? (phase === 'boss' ? 'BOSS IN ' : 'NEXT WAVE IN ') + Math.ceil(phaseTimer)
          : phase === 'transition'
            ? 'NEXT FLOOR IN ' + Math.ceil(phaseTimer)
            : 'WAVE ' + pad(wave) + ' / 03',
      610,
      34,
      12,
      '#d4d7c3',
      'center',
    );
    if (phase === 'break' || phase === 'boss' || phase === 'transition')
      text('ENTER TO START NOW', 610, 50, 9, '#e3a65e', 'center');
    if (phase === 'wave' && waveTimer < Infinity) {
      const left = Math.max(0, Math.ceil(waveTimer));
      text(
        (wave < 3 ? 'NEXT WAVE IN ' : 'BOSS IN ') + left,
        610,
        50,
        10,
        left <= 10 ? '#ff6a4c' : '#e3a65e',
        'center',
      );
    }
    drawStreak();
    text('◆ ' + player.scrap, 915, 35, 16, '#efc477', 'right');
    text('SCRAP', 915, 19, 9, '#9da694', 'right');
    rect(0, 555, W, 45, '#1b241e');
    rect(0, 555, W, 2, '#59634e');
    text('[ Q ]', 22, 582, 12, '#e9a963');
    text(weapons[weapon].name + ' LV ' + weaponLevels[weapon], 75, 582, 12, '#f0ebd6');
    if (weapons[weapon].mag) {
      const ammo = player.ammo[weapon];
      text(
        player.reload > 0 ? 'RELOADING' : ammo + ' / ' + weapons[weapon].mag,
        178,
        582,
        12,
        player.reload > 0 || ammo <= weapons[weapon].mag / 4 ? '#ff7a5c' : '#f5c27e',
      );
    }
    // Tools appear in the bar once they are unlocked.
    if (unlocked(GUN_UPGRADE)) text('E UPGRADE / ' + upgradeCost(), 290, 582, 10, '#e9a963');
    for (let type = 1; type < TURRETS.length; type++) {
      if (!unlocked(TURRETS[type])) continue;
      const x = 396 + (type - 1) * 77,
        price = turretPrice(type);
      if (build === type) rect(x - 5, 566, 74, 24, '#39463a');
      text(type + ' ' + TURRETS[type].name, x, 577, 10, build === type ? '#f5c27e' : '#b8c2ac');
      text('◆ ' + price, x + 12, 588, 9, player.scrap >= price ? '#efc477' : '#7d6a5c');
    }
    if (unlocked(BOT)) drawBotOffer();
    text('KILLS ' + kills, 920, 582, 11, '#96a18e', 'right');
    if (messageTime > 0) {
      ctx.globalAlpha = Math.min(1, messageTime * 2);
      rect(W / 2 - 210, 95, 420, 38, '#1c2721');
      text(message, W / 2, 119, 14, '#f0cb8b', 'center');
      ctx.globalAlpha = 1;
    }
    if (hint && state === 'playing') drawHint();
    if (state === 'perk') drawPerks();
    if (state === 'paused') {
      rect(0, 0, W, H, '#101712bb');
      text('PAUSED', W / 2, 130, 30, '#f1e9d1', 'center');
      text('PRESS ESC TO RESUME', W / 2, 158, 12, '#b7c0ad', 'center');
      [
        ['W A S D', 'MOVE'],
        ['MOUSE', 'AIM AND SHOOT'],
        ['SPACE', 'DASH'],
        ['Q', 'CHANGE WEAPON'],
        ['R', 'RELOAD EARLY'],
        ['E', 'UPGRADE THIS WEAPON'],
        ['1 - 5', 'BUILD TURRETS, CLICK OR DRAG'],
        ['F', 'FIX OR LEVEL UP THE TURRET YOU POINT AT'],
        ['X', 'SELL THE TURRET YOU POINT AT'],
        ['6', 'HIRE A REPAIR BOT'],
        ['ENTER', 'START THE NEXT ROUND NOW'],
        ['M', 'SOUND ON OR OFF'],
      ].forEach(([key, use], i) => {
        text(key, 400, 205 + i * 25, 13, '#f5c27e', 'right');
        text(use, 425, 205 + i * 25, 13, '#dddcc4');
      });
    }
  }
  function drawBotOffer() {
    const botsFull = bots.length >= BOT.max;
    text('6 BOT ' + bots.length + '/' + BOT.max, 781, 577, 10, '#b8c2ac');
    text(
      botsFull ? 'MAX' : '◆ ' + botPrice(),
      793,
      588,
      9,
      !botsFull && player.scrap >= botPrice() ? '#efc477' : '#7d6a5c',
    );
  }
  function drawHint() {
    const s = HINTS[hint.id].text,
      width = s.length * 9 + 36;
    rect(W / 2 - width / 2 - 2, 476, width + 4, 38, hint.done ? '#9fe08a' : '#e99951');
    rect(W / 2 - width / 2, 478, width, 34, '#141b16');
    text(s, W / 2, 500, 14, hint.done ? '#9fe08a' : '#f0ebd6', 'center');
  }
  function drawPerks() {
    rect(0, 0, W, H, '#101712cc');
    text('CHOOSE A PERK', W / 2, 165, 30, '#f1e9d1', 'center');
    text('CLICK A CARD OR PRESS 1, 2 OR 3', W / 2, 190, 12, '#b7c0ad', 'center');
    const hovered = perkAt(mouse.x, mouse.y);
    perkChoices.forEach((perk, i) => {
      const c = perkCard(i),
        center = c.x + c.w / 2;
      rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4, i === hovered ? '#e99951' : '#596353');
      rect(c.x, c.y, c.w, c.h, i === hovered ? '#2d382e' : '#1f2a22');
      text(String(i + 1), center, c.y + 38, 22, '#e99951', 'center');
      text(perk.name, center, c.y + 75, 17, '#f0ebd6', 'center');
      perk.text.forEach((line, n) => text(line, center, c.y + 107 + n * 18, 12, '#b8c2ac', 'center'));
      text(
        perk.bonus ? 'BONUS' : 'LEVEL ' + (player.perks[perk.id] + 1) + ' / ' + perk.max,
        center,
        c.y + 168,
        10,
        '#85917e',
        'center',
      );
    });
  }
  function loop(t) {
    let dt = Math.min((t - last) / 1000 || 0, 0.05);
    last = t;
    shake = Math.max(0, shake - dt * 20);
    let speed = 1;
    if (state === 'playing' && freezeTime > 0) {
      freezeTime -= dt;
      speed = 0;
    } else if (state === 'playing' && slowTime > 0) {
      slowTime -= dt;
      speed = 0.35;
    }
    update(dt * speed);
    updateSound(dt);
    render();
    requestAnimationFrame(loop);
  }
  function coords(e) {
    let r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) * W) / r.width;
    mouse.y = ((e.clientY - r.top) * H) / r.height;
  }
  canvas.addEventListener('mousemove', (e) => {
    const from = { x: mouse.x, y: mouse.y };
    coords(e);
    if (build && mouse.down && state === 'playing') buildAlong(from, mouse);
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    build = 0;
  });
  canvas.addEventListener('mousedown', (e) => {
    coords(e);
    if (e.button === 0 && state === 'perk') {
      choosePerk(perkAt(mouse.x, mouse.y));
      return;
    }
    if (e.button === 0 && state === 'playing') {
      mouse.down = true;
      if (build) tryBuild(mouse.x, mouse.y);
    }
  });
  window.addEventListener('mouseup', () => (mouse.down = false));
  window.addEventListener('blur', () => {
    mouse.down = false;
    keys = {};
    if (state === 'playing') state = 'paused';
  });
  window.addEventListener('keydown', (e) => {
    let k = e.key.toLowerCase();
    if (
      state !== 'title' &&
      state !== 'end' &&
      ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)
    )
      e.preventDefault();
    if (e.repeat) return;
    keys[k] = true;
    if (k === 'm') toggleMute();
    if (k === 'enter') {
      if (state === 'end') {
        e.preventDefault();
        reset();
      } else if (state === 'playing') skipBreak();
    }
    if (k === ' ' && state === 'playing') dash();
    if (state === 'perk' && k.length === 1 && '123'.includes(k)) {
      choosePerk(Number(k) - 1);
      return;
    }
    if (k === 'q' && state === 'playing') {
      weapon = (weapon + 1) % 3;
      player.reload = 0;
      // Drawing a weapon takes a moment, so swapping is not a free escape from reloading.
      player.fire = Math.max(player.fire, DRAW_TIME);
      build = 0;
      announce(weapons[weapon].name + ' EQUIPPED', 1);
    }
    if (k === 'r' && state === 'playing') startReload();
    if (k === 'e' && state === 'playing') upgradeWeapon();
    if (k === 'f' && state === 'playing') improveTurret();
    if (k === 'x' && state === 'playing') sellTurret();
    if (k === '6' && state === 'playing') hireBot();
    if (k.length === 1 && '12345'.includes(k) && state === 'playing' && !lockedTool(TURRETS[k])) {
      build = build === Number(k) ? 0 : Number(k);
      mouse.down = false;
    }
    if (k === 'escape') {
      if (build) build = 0;
      else if (state === 'playing') state = 'paused';
      else if (state === 'paused') state = 'playing';
    }
  });
  window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false));
  start.onclick = reset;
  if (best) document.getElementById('best').textContent = bestText();
  drawFloor();
  requestAnimationFrame(loop);
})();
