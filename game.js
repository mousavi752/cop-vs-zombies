(() => {
  'use strict';
  // Drawing, sound and input. The rules are in sim.js. Solo play runs them right here; in co-op the
  // server runs them, and this file only shows the snapshots that net.js receives.
  const $ = (id) => document.getElementById(id),
    canvas = $('game'),
    ctx = canvas.getContext('2d'),
    overlay = $('overlay');
  const {
    W,
    H,
    arena,
    weapons,
    floors,
    enemyTypes,
    perks,
    TURRETS,
    TURRET_TILE,
    TURRET_MAX_LEVEL,
    SHELL,
    BOT,
    GUN_UPGRADE,
    BLAST,
    SWING_TIME,
    STREAK_TIME,
    REVIVE,
    POWER,
  } = createSim.data;
  const TOUCH = matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search);
  // Phones show only the room itself. The bars above and below it become real buttons.
  const VIEW = TOUCH ? { y: 62, h: 493, text: 1.25 } : { y: 0, h: H, text: 1 };
  // Uniform, cap brim and cap top for each player.
  const UNIFORMS = [
    { body: '#4f7f92', brim: '#2c4c59', cap: '#6b9aa7', name: '#9fd0e0' },
    { body: '#a35d4a', brim: '#5c2d22', cap: '#c98570', name: '#f0a893' },
    { body: '#6f8f4a', brim: '#3b4f24', cap: '#96b56c', name: '#c0e094' },
    { body: '#8a6aa8', brim: '#483360', cap: '#ad8fc9', name: '#d4b8ee' },
  ];
  let sim = createSim(),
    // The server connection, while in a co-op room.
    net = null,
    inRoom = false,
    myId = 0,
    // Where this device thinks its own player is, ahead of what the server last said.
    ahead = null,
    touch = null;
  // A copy of the current state of the rules, refreshed every frame by sync().
  let state = 'title',
    player = null,
    players = [],
    scrap = 0,
    enemies = [],
    bullets = [],
    pickups = [],
    towers = [],
    bots = [],
    shells = [],
    mutations = [],
    floor = 1,
    wave = 1,
    kills = 0,
    timer = 0,
    phase = 'wave',
    phaseTimer = 0,
    waveTimer = 0,
    blackoutIn = Infinity,
    blackoutTime = 0,
    power = null,
    perkTime = Infinity,
    weapon = 0,
    weaponLevels = [1, 1, 1],
    perkChoices = [];
  let keys = {},
    mouse = { x: 650, y: 300, down: false },
    particles = [],
    decals = [],
    build = 0,
    menu = false,
    message = '',
    messageTime = 0,
    last = 0,
    shake = 0,
    freezeTime = 0,
    slowTime = 0,
    growlTimer = 3,
    heartTimer = 0,
    best = loadBest(),
    hint = null,
    hintQueue = [],
    seenHints = loadHints();
  const loadout = document.querySelector('.loadout');
  // Each hint is shown once ever, and goes away as soon as the player does what it says.
  const HINT_TIME = 12,
    HINTS = {
      move: { text: 'MOVE WITH  W A S D', done: () => player.moving },
      shoot: { text: 'AIM WITH THE MOUSE  ·  HOLD CLICK TO SHOOT', done: () => mouse.down || touch?.fire },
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
      grabber: { text: 'TEAL ONES GRAB YOU  ·  ONLY A TEAMMATE CAN SHOOT YOU FREE' },
      power: { text: 'TWO PLAYERS: STAND ON THE LEFT AND RIGHT SWITCH TOGETHER' },
    };
  // What to say instead on a phone.
  const TOUCH_HINTS = {
    move: 'DRAG YOUR LEFT THUMB TO MOVE',
    shoot: 'DRAG YOUR RIGHT THUMB TO AIM AND SHOOT',
    dash: 'TAP DASH TO GET OUT OF TROUBLE',
    build: 'TAP BUILD, PICK A TURRET, THEN TAP OR DRAG',
    gun: 'TAP GUN + TO MAKE YOUR GUN STRONGER',
    bot: 'BUILD MENU: HIRE A BOT  ·  IT FIXES TURRETS',
    fix: 'TAP A DAMAGED TURRET TO FIX IT',
  };
  const CONTROLS = [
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
    ],
    TOUCH_CONTROLS = [
      ['LEFT THUMB', 'MOVE'],
      ['RIGHT THUMB', 'AIM AND SHOOT'],
      ['DASH', 'GET OUT OF TROUBLE'],
      ['SWAP', 'CHANGE WEAPON'],
      ['GUN +', 'UPGRADE THIS WEAPON'],
      ['BUILD', 'TURRETS AND REPAIR BOTS'],
      ['TAP A TURRET', 'FIX, LEVEL UP OR SELL IT'],
    ];
  const PERK_CARD = { w: 250, h: 190, gap: 25, y: 215 };
  const rand = (a, b) => a + Math.random() * (b - a),
    clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pad = (n) => String(n).padStart(2, '0'),
    touchesBox = ([bx, by, bw, bh], x, y, r) =>
      Math.hypot(x - clamp(x, bx, bx + bw), y - clamp(y, by, by + bh)) < r;
  const puddles = Array.from({ length: 9 }, (_, i) => ({
    ...floorSpot(i + 200),
    r: 18 + scatter(i + 300) * 18,
  })).filter((p) => ![...floors[1].walls, ...floors[1].water].some((box) => touchesBox(box, p.x, p.y, p.r)));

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
    showMessage(muted ? 'SOUND OFF' : 'SOUND ON', 1);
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
      const base = 440 * (1 + sim.streakTier(player) * 0.25);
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
    if (!audio || muted || !sounds[name]) return;
    // Many hits can land in one frame; a short gap keeps them from stacking into clipping.
    if (audio.currentTime - (lastPlayed[name] ?? -1) < 0.04) return;
    lastPlayed[name] = audio.currentTime;
    sounds[name]();
  }

  function showMessage(text, time) {
    message = text;
    messageTime = time;
  }
  // Short-lived things the rules report. Events with a player id are only for that player.
  const mine = (to) => to === undefined || to === null || to === myId;
  const EVENTS = {
    sound: (name, to) => mine(to) && play(name),
    // Announcements of a new tool come with the key that uses it.
    message(text, time, key, to) {
      if (!mine(to)) return;
      if (key) text = TOUCH ? 'NEW  /  ' + text : 'NEW  /  PRESS ' + key + ' FOR ' + text;
      showMessage(text, time);
    },
    shake: (amount, to) => mine(to) && (shake = Math.max(shake, amount)),
    freeze: (time) => (freezeTime = Math.max(freezeTime, time)),
    slow: (time) => (slowTime = time),
    hint: (id) => showHint(id),
    particle: (p) => particles.push(p),
    burst: (x, y, color, n) => burst(x, y, color, n),
    decal(d) {
      decals.push(d);
      if (decals.length > 45) decals.shift();
    },
    floor(index) {
      particles = [];
      decals = [];
      music?.start(index);
    },
    perks() {
      build = 0;
      mouse.down = false;
      touch?.reset();
    },
  };
  function handleEvent(type, ...args) {
    if (Object.hasOwn(EVENTS, type)) EVENTS[type](...args);
  }
  function burst(x, y, color, n) {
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
  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      if (p.beam) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    particles = particles.filter((p) => p.life > 0).slice(-450);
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
  function loadHints() {
    try {
      return new Set(JSON.parse(localStorage.getItem('dead-shift-hints')) || []);
    } catch {
      return new Set();
    }
  }
  function showHint(id) {
    if (HINTS[id] && !seenHints.has(id) && hint?.id !== id && !hintQueue.includes(id)) hintQueue.push(id);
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
  function lampPower() {
    if (sim.mutated('dark')) return 0.12;
    if (blackoutTime > 0) return blackoutTime < 0.5 ? 1 - blackoutTime * 2 : 0;
    return blackoutIn < 1.2 && phase === 'wave' ? 0.55 + Math.sin(last / 70) * 0.4 : 1;
  }
  // 0 is calm, 1 is panic. Drives the music.
  function danger() {
    if (state === 'perk' || player.down) return 0.12;
    let close = 0;
    for (const e of enemies) close += clamp(1 - dist(e, player) / 330, 0, 1);
    let level = 0.16 + close / 7 + (enemies.length / sim.maxAlive()) * 0.4;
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

  // Fills every tile the cursor crossed, so even a fast drag leaves no gaps.
  function buildAlong(from, to) {
    const steps = Math.ceil(dist(from, to) / (TURRET_TILE / 4)),
      done = new Set();
    for (let i = 1; i <= steps; i++) {
      const tile = sim.turretTile(
          from.x + ((to.x - from.x) * i) / steps,
          from.y + ((to.y - from.y) * i) / steps,
        ),
        key = tile.x + ',' + tile.y;
      if (done.has(key) || !sim.canBuildAt(tile)) continue;
      done.add(key);
      send('build', build, tile.x, tile.y, true);
    }
  }
  const turretAtCursor = () => sim.turretAt(mouse.x, mouse.y);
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
    ctx.drawImage((floorArt[sim.currentMap().theme] ??= buildFloorArt((floor - 1) % floors.length)), 0, 0);
    ctx.fillStyle = sim.currentMap().palette.stain;
    for (const d of decals) {
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, 7);
      ctx.fill();
      ctx.fillRect(d.x + d.r * 0.8, d.y - d.r * 0.5, 4, 3);
      ctx.fillRect(d.x - d.r * 1.2, d.y + d.r * 0.3, 5, 4);
    }
    if (sim.currentMap().theme === 'drain') drawRipples();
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
    // Long arms, raised around whoever it holds.
    if (e.type === 'grabber') {
      const lift = e.hold ? -12 : 0;
      parts.push([-18, -6 + lift, 6, 20, c], [12, -6 + lift, 6, 20, c]);
      parts.push(
        [-19, (e.hold ? -14 : 12) + lift / 3, 8, 5, skin],
        [11, (e.hold ? -14 : 12) + lift / 3, 8, 5, skin],
      );
    }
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
  function drawWeapon(p) {
    const swing = p.weapon === 2 && p.swing > 0 ? 1.1 - (p.swing / SWING_TIME) * 2.2 : 0,
      kick = p.flash > 0 ? -4 : 0;
    ctx.save();
    ctx.rotate(p.angle + swing);
    if (p.weapon === 0)
      drawParts([
        [6 + kick, -3, 15, 5, '#4a5358'],
        [18 + kick, -2, 4, 3, '#9da999'],
      ]);
    else if (p.weapon === 1)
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
  function drawPlayer(p) {
    const uniform = UNIFORMS[p.id] || UNIFORMS[0];
    const swing = p.moving ? Math.sin(p.step) : 0,
      stride = Math.round(swing * 4),
      look = Math.round(Math.cos(p.angle) * 2),
      hurt = p.inv > 0 && Math.floor(last / 60) % 2;
    drawShadow(p.x, p.y + 15, 13);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - Math.abs(swing) * 1.5));
    if (p.down) {
      ctx.rotate(Math.PI / 2);
      ctx.globalAlpha = 0.75;
    }
    const aimingUp = Math.sin(p.angle) < 0;
    if (aimingUp && !p.down) drawWeapon(p);
    drawParts([
      [-7, 11, 6, 6 + Math.min(0, stride), '#1f2f38'],
      [1, 11, 6, 6 - Math.max(0, stride), '#1f2f38'],
      [-9, -7, 18, 18, hurt ? '#ead6a2' : uniform.body],
      [-9, 7, 18, 3, '#22333b'],
      [-12, -4 + stride / 2, 4, 11, '#d7ad82'],
      [8, -4 - stride / 2, 4, 11, '#d7ad82'],
      [-7, -12, 14, 11, '#dcba8d'],
      [-9, -14, 18, 5, uniform.brim],
      [-6, -18, 12, 4, uniform.cap],
      [-2 + look, -14, 4, 4, '#f0cf6f'],
      [-4 + look, -8, 2, 3, '#2a221c'],
      [3 + look, -8, 2, 3, '#2a221c'],
    ]);
    if (!aimingUp && !p.down) drawWeapon(p);
    ctx.restore();
  }
  // Names, health and the revive ring of a team. Solo play needs none of this.
  function drawPlayerStatus(p) {
    if (players.length < 2) return;
    const { name } = UNIFORMS[p.id] || UNIFORMS[0];
    if (p !== player || p.down)
      text(p.name, p.x, p.y - 32, 10 * VIEW.text, p.down ? '#ff7a5c' : name, 'center');
    if (p !== player && !p.down) {
      rect(p.x - 15, p.y - 28, 30, 5, '#0a0e0c');
      rect(p.x - 14, p.y - 27, 28 * clamp(p.hp / p.max, 0, 1), 3, '#8fd18a');
    }
    if (p.held)
      text(p === player ? 'GRABBED' : 'SHOOT IT OFF', p.x, p.y + 38, 11 * VIEW.text, '#6ff0e4', 'center');
    if (!p.down) return;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ff5a3c';
    ctx.globalAlpha = 0.45 + Math.sin(last / 180) * 0.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, REVIVE.reach, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (p.revive <= 0) return;
    ctx.strokeStyle = '#9fe08a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, REVIVE.reach, -Math.PI / 2, -Math.PI / 2 + (p.revive / REVIVE.time) * Math.PI * 2);
    ctx.stroke();
  }
  // The two power switches, shown only during a co-op blackout.
  function drawSwitches() {
    if (!power) return;
    POWER.spots.forEach((spot, i) => {
      const held = power.held[i],
        color = held ? '#9fe08a' : '#ffcf5c';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = held ? 1 : 0.6 + Math.sin(last / 150) * 0.35;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, POWER.reach, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
      rect(spot.x - 9, spot.y - 13, 18, 26, '#0a0e0c');
      rect(spot.x - 7, spot.y - 11, 14, 22, '#39463a');
      rect(spot.x - 3, spot.y + (held ? -9 : 1), 6, 8, color);
      text(held ? 'HOLD' : 'SWITCH', spot.x, spot.y - 44, 11 * VIEW.text, color, 'center');
      if (power.progress <= 0) return;
      rect(spot.x - 20, spot.y + 42, 40, 6, '#0a0e0c');
      rect(spot.x - 19, spot.y + 43, 38 * clamp(power.progress / POWER.time, 0, 1), 4, '#9fe08a');
    });
  }
  function drawTeam() {
    if (players.length < 2) return;
    players.forEach((p, i) => {
      const y = VIEW.y + (TOUCH ? 72 : 90) + i * 20;
      ctx.globalAlpha = p.gone ? 0.4 : 0.9;
      text(p.name, 40, y, 10 * VIEW.text, (UNIFORMS[p.id] || UNIFORMS[0]).name);
      rect(140, y - 8, 60, 7, '#0a0e0c');
      rect(141, y - 7, 58 * clamp(p.hp / p.max, 0, 1), 5, '#8fd18a');
      if (p.down || p.gone) text(p.gone ? 'OFFLINE' : 'DOWN', 206, y, 10, '#ff7a5c');
      ctx.globalAlpha = 1;
    });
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
    if (hovered) drawRange(hovered.x, hovered.y, sim.turretStats(hovered).range, '#ffd86b');
    // Phones get buttons for this instead.
    if (hovered && !TOUCH) {
      const damaged = hovered.hp < hovered.max,
        action = damaged
          ? 'F  REPAIR ' + sim.repairCost(hovered)
          : hovered.level >= TURRET_MAX_LEVEL
            ? 'MAX LEVEL'
            : 'F  UPGRADE ' + sim.turretUpgradeCost(hovered),
        x = clamp(hovered.x, 110, W - 110),
        y = hovered.y > 140 ? hovered.y - 66 : hovered.y + 26;
      rect(x - 85, y, 170, 36, '#141b16ee');
      text(TURRETS[hovered.type].name + ' LV ' + hovered.level, x, y + 14, 11, '#f0ebd6', 'center');
      text(action + '   X  SELL ' + sim.sellValue(hovered), x, y + 28, 10, '#f5c27e', 'center');
    }
    if (!build) return;
    const tile = sim.turretTile(mouse.x, mouse.y);
    if (!hovered) {
      const color = sim.canBuildAt(tile) && scrap >= sim.turretPrice(build) ? '#9fe08a' : '#ff5a3c';
      ctx.globalAlpha = 0.4;
      rect(tile.x - 16, tile.y - 16, 32, 32, color);
      ctx.globalAlpha = 1;
      drawRange(tile.x, tile.y, TURRETS[build].range, color);
    }
    if (!TOUCH)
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
    const { lamps, palette } = sim.currentMap();
    const lit = lampPower();
    lamps.forEach(([x, y], i) => {
      const flicker = lit * 0.92 + Math.sin(last / 90 + i * 5) * 0.03 + Math.sin(last / 730 + i * 2) * 0.05;
      add(x, y, 185, palette.lamp, 0.8 * flicker, 0.17 * flicker);
    });
    for (const p of players) {
      add(p.x, p.y, p.down ? 70 : 105, p.down ? '#ff8a70' : '#ffe9c4', 0.75, 0.04);
      if (p.flash > 0 && !p.down) {
        // The Uzi fires so fast that a full-strength flash would strobe the screen.
        const strength = p.weapon === 1 ? 0.4 : 1;
        add(
          p.x + Math.cos(p.angle) * 26,
          p.y + Math.sin(p.angle) * 26,
          120,
          '#ffc46b',
          0.6 * strength,
          0.32 * strength,
        );
      }
    }
    sim.currentMap().vents.forEach(([x, y], i) => {
      if (sim.ventState(i) === 'warn') add(x, y, 62, '#ff5a2c', 0.8, 0.5);
      if (sim.ventState(i) === 'burst') add(x, y, 85, '#ffe0c0', 0.8, 0.3);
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
    if (power) for (const spot of POWER.spots) add(spot.x, spot.y, 80, '#ffcf5c', 0.8, 0.25);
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
  function clipToSight(g, p) {
    g.beginPath();
    g.moveTo(p.x, p.y);
    for (let i = 0; i <= 60; i++) {
      const a = p.angle - 0.5 + i / 60,
        dx = Math.cos(a),
        dy = Math.sin(a),
        reach = Math.min(CONE_RANGE, sim.rayToWall(p.x, p.y, dx, dy) + 14);
      g.lineTo(p.x + dx * reach, p.y + dy * reach);
    }
    g.clip();
  }
  function drawCone(g, p, alpha) {
    g.save();
    clipToSight(g, p);
    g.globalAlpha = alpha;
    g.translate(p.x, p.y);
    g.rotate(p.angle);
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
    g.fillStyle = sim.currentMap().palette.dark;
    g.fillRect(0, 0, W, H);
    // In a blackout the room goes almost fully black.
    g.globalAlpha = (1 - lampPower()) * 0.6;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      g.globalAlpha = clamp(l.power, 0, 1);
      g.drawImage(glowSprite('#ffffff'), l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    const awake = players.filter((p) => !p.down && !p.gone);
    for (const p of awake) drawCone(g, p, 0.95);
    ctx.drawImage(lightLayer, 0, 0, W, H);
    for (const l of lights) glow(l.x, l.y, l.r, l.color, l.tint);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of awake) drawCone(ctx, p, 0.1);
    ctx.restore();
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
    if (player.down) return;
    if (player.reload > 0 && weapons[weapon].mag) {
      const done = 1 - player.reload / sim.reloadTime(player);
      rect(player.x - 17, player.y - 31, 34, 6, '#0a0e0c');
      rect(player.x - 16, player.y - 30, 32 * clamp(done, 0, 1), 4, '#f5c27e');
    }
    const low = player.hp < player.max * 0.3,
      // Longer protection comes from a revive, not from a hit.
      hurt = player.inv > 1 ? 0 : clamp((player.inv - 0.4) * 2, 0, 0.5);
    ctx.globalAlpha = Math.max(hurt, low ? 0.42 + Math.sin(last / 170) * 0.16 : 0);
    if (ctx.globalAlpha > 0) ctx.drawImage(redEdge, 0, 0);
    ctx.globalAlpha = 1;
  }
  function drawStreak() {
    const { streak, streakTimer } = player;
    if (streak < 2) return;
    const tier = sim.streakTier(player),
      color = ['#d4d7c3', '#f2c66e', '#f5a04c', '#ef7440', '#ff4d38'][tier];
    text(streak + ' KILL STREAK', 915, 92, 14, color, 'right');
    if (tier) text('SCRAP +' + tier * 25 + '%  DAMAGE +' + tier * 10 + '%', 915, 122, 10, color, 'right');
    rect(795, 99, 120, 5, '#0a0e0c');
    const width = 120 * clamp(streakTimer / STREAK_TIME, 0, 1);
    rect(915 - width, 99, width, 5, color);
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, -VIEW.y);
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
    const here = players.filter((p) => !p.gone),
      figures = [...enemies, ...bots.filter((b) => b.inside), ...here];
    figures.sort((a, b) => a.y - b.y);
    for (const f of figures) here.includes(f) ? drawPlayer(f) : bots.includes(f) ? drawBot(f) : drawEnemy(f);
    drawLighting();
    for (const e of enemies) drawEnemyGlow(e);
    for (const e of enemies) drawHealthBar(e);
    for (const t of towers) drawTurretStatus(t);
    for (const b of bots) if (b.inside) drawBotStatus(b);
    for (const shell of shells) drawShell(shell);
    if (sim.currentMap().theme === 'boiler') drawEmbers();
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
    drawSwitches();
    for (const p of here) drawPlayerStatus(p);
    if (player) drawDanger();
    if (player) drawBuildHelp();
    ctx.restore();
    if (!player) return;
    if (!TOUCH) drawBars();
    drawStreak();
    drawTeam();
    if (messageTime > 0) {
      ctx.globalAlpha = Math.min(1, messageTime * 2);
      const width = Math.max(420, message.length * 9 * VIEW.text + 24);
      rect(W / 2 - width / 2, 95, width, 38, '#1c2721');
      text(message, W / 2, 119, 14 * VIEW.text, '#f0cb8b', 'center');
      ctx.globalAlpha = 1;
    }
    if (hint && state === 'playing' && !player.down) drawHint();
    if (state === 'playing' && player.down)
      text('YOU ARE DOWN  ·  A TEAMMATE CAN REVIVE YOU', W / 2, 444, 16, '#ff9a80', 'center');
    if (state === 'perk') drawPerks();
    if (state === 'paused' || menu) drawMenu();
  }
  function drawMenu() {
    rect(0, 0, W, H, '#101712bb');
    text(inRoom ? 'MENU' : 'PAUSED', W / 2, 130, 30, '#f1e9d1', 'center');
    const back = TOUCH ? 'TAP TO GO BACK' : 'PRESS ESC TO GO BACK';
    text(
      (inRoom ? 'THE GAME KEEPS RUNNING  ·  ' : '') + back,
      W / 2,
      158,
      12 * VIEW.text,
      '#b7c0ad',
      'center',
    );
    (TOUCH ? TOUCH_CONTROLS : CONTROLS).forEach(([key, use], i) => {
      text(key, 400, 205 + i * 25 * VIEW.text, 13 * VIEW.text, '#f5c27e', 'right');
      text(use, 425, 205 + i * 25 * VIEW.text, 13 * VIEW.text, '#dddcc4');
    });
  }
  // The bars above and below the room. On phones, updateTouchBar() shows the same things as buttons.
  function drawBars() {
    rect(0, 0, W, 62, '#1b241e');
    rect(0, 60, W, 2, '#59634e');
    text('✚', 22, 28, 18, '#e48b71');
    text('HEALTH', 45, 20, 10, '#9ea897');
    rect(45, 28, 125, 9, '#354136');
    rect(45, 28, 125 * Math.max(0, player.hp / player.max), 9, '#d77b65');
    text(Math.max(0, Math.ceil(player.hp)) + ' / ' + player.max, 178, 37, 11, '#dddcc4');
    let dashReady = 1 - clamp(player.dashCooldown / sim.dashCooldown(player), 0, 1);
    rect(45, 44, 125, 5, '#354136');
    rect(45, 44, 125 * dashReady, 5, dashReady === 1 ? '#8fc9d6' : '#557680');
    text('DASH', 178, 51, 9, dashReady === 1 ? '#8fc9d6' : '#7d8a80');
    text('FLOOR ' + pad(floor), 300, 22, 11, '#e3a65e');
    if (mutations.length) text(mutations.map((m) => m.name).join(' + '), 300, 53, 9, '#ff7a5c');
    text(sim.currentMap().name, 300, 40, 13, '#e8e4d1');
    text(
      phase === 'bossfight'
        ? 'BOSS FIGHT'
        : phase === 'break' || phase === 'boss' || phase === 'setup'
          ? (phase === 'boss' ? 'BOSS IN ' : phase === 'setup' ? 'BUILD TIME ' : 'NEXT WAVE IN ') + Math.ceil(phaseTimer)
          : phase === 'transition'
            ? 'NEXT FLOOR IN ' + Math.ceil(phaseTimer)
            : 'WAVE ' + pad(wave) + ' / 03',
      610,
      34,
      12,
      '#d4d7c3',
      'center',
    );
    if (phase !== 'wave' && phase !== 'bossfight')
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
    text('◆ ' + scrap, 915, 35, 16, '#efc477', 'right');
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
    if (sim.unlocked(GUN_UPGRADE)) text('E UPGRADE / ' + sim.upgradeCost(player), 290, 582, 10, '#e9a963');
    for (let type = 1; type < TURRETS.length; type++) {
      if (!sim.unlocked(TURRETS[type])) continue;
      const x = 396 + (type - 1) * 77,
        price = sim.turretPrice(type);
      if (build === type) rect(x - 5, 566, 74, 24, '#39463a');
      text(type + ' ' + TURRETS[type].name, x, 577, 10, build === type ? '#f5c27e' : '#b8c2ac');
      text('◆ ' + price, x + 12, 588, 9, scrap >= price ? '#efc477' : '#7d6a5c');
    }
    if (sim.unlocked(BOT)) drawBotOffer();
    text('KILLS ' + kills, 920, 582, 11, '#96a18e', 'right');
  }
  function drawBotOffer() {
    const botsFull = bots.length >= BOT.max;
    text('6 BOT ' + bots.length + '/' + BOT.max, 781, 577, 10, '#b8c2ac');
    text(
      botsFull ? 'MAX' : '◆ ' + sim.botPrice(),
      793,
      588,
      9,
      !botsFull && scrap >= sim.botPrice() ? '#efc477' : '#7d6a5c',
    );
  }
  function drawHint() {
    // Stays clear of the phone buttons along the bottom.
    const y = TOUCH ? 420 : 476;
    const s = (TOUCH && TOUCH_HINTS[hint.id]) || HINTS[hint.id].text,
      width = s.length * 9 * VIEW.text + 36;
    rect(W / 2 - width / 2 - 2, y, width + 4, 38, hint.done ? '#9fe08a' : '#e99951');
    rect(W / 2 - width / 2, y + 2, width, 34, '#141b16');
    text(s, W / 2, y + 24, 14 * VIEW.text, hint.done ? '#9fe08a' : '#f0ebd6', 'center');
  }
  function drawPerks() {
    rect(0, 0, W, H, '#101712cc');
    text('CHOOSE A PERK', W / 2, 165, 30, '#f1e9d1', 'center');
    if (!perkChoices.length) {
      text('WAITING FOR THE OTHERS', W / 2, 300, 16, '#b7c0ad', 'center');
      return;
    }
    const how = TOUCH ? 'TAP A CARD' : 'CLICK A CARD OR PRESS 1, 2 OR 3',
      left = perkTime < Infinity ? '  ·  ' + Math.ceil(perkTime) + ' SECONDS LEFT' : '';
    text(how + left, W / 2, 190, 12 * VIEW.text, '#b7c0ad', 'center');
    const hovered = perkAt(mouse.x, mouse.y);
    perkChoices.forEach((perk, i) => {
      const c = perkCard(i),
        center = c.x + c.w / 2;
      rect(c.x - 2, c.y - 2, c.w + 4, c.h + 4, i === hovered ? '#e99951' : '#596353');
      rect(c.x, c.y, c.w, c.h, i === hovered ? '#2d382e' : '#1f2a22');
      text(String(i + 1), center, c.y + 38, 22, '#e99951', 'center');
      text(perk.name, center, c.y + 75, 17 * VIEW.text, '#f0ebd6', 'center');
      perk.text.forEach((line, n) =>
        text(line, center, c.y + 107 + n * 18, 12 * VIEW.text, '#b8c2ac', 'center'),
      );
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
  function sync() {
    let status;
    ({
      state: status,
      players,
      team: { scrap },
      enemies,
      bullets,
      pickups,
      towers,
      bots,
      shells,
      mutations,
      floor,
      wave,
      kills,
      timer,
      phase,
      phaseTimer,
      waveTimer,
      blackoutIn,
      blackoutTime,
      power,
      perkTime,
    } = sim.state());
    player = players.find((p) => p.id === myId) || null;
    if (!player) return;
    ({ weapon, weaponLevels } = player);
    perkChoices = player.choices.map((id) => perks.find((perk) => perk.id === id));
    // A paused game stays paused, whatever the rules say.
    if (state === 'paused' && status === 'playing') return;
    if (status !== state) enterState(status);
  }
  function enterState(next) {
    // Someone who joins a running game missed the start of this floor.
    if (inRoom && state === 'title') music?.start((floor - 1) % floors.length);
    state = next;
    if (next === 'end') showEnd();
    else overlay.classList.add('hidden');
  }
  // Sends an action to the rules, wherever they run.
  function send(...command) {
    if (net) net.command(...command);
    else sim.command(myId, ...command);
  }
  function readInput() {
    const typing = menu || state !== 'playing',
      key = (a, b) => (keys[a] || keys[b] ? 1 : 0);
    if (touch) return { ...touch, fire: touch.fire && !build && !typing };
    return {
      dx: typing ? 0 : key('d', 'arrowright') - key('a', 'arrowleft'),
      dy: typing ? 0 : key('s', 'arrowdown') - key('w', 'arrowup'),
      angle: player ? Math.atan2(mouse.y - player.y, mouse.x - player.x) : 0,
      fire: mouse.down && !build && !typing,
    };
  }
  function updateSolo(dt) {
    let speed = 1;
    if (state === 'playing' && freezeTime > 0) {
      freezeTime -= dt;
      speed = 0;
    } else if (state === 'playing' && slowTime > 0) {
      slowTime -= dt;
      speed = 0.35;
    }
    if (state !== 'playing' && state !== 'perk') return;
    sim.hold = learningBasics();
    sim.setInput(myId, readInput());
    sim.update(dt * speed);
  }
  function updateCoop(dt) {
    const snapshot = net.sample();
    if (!snapshot) return;
    sim.load(snapshot);
    const me = snapshot.players.find((p) => p.id === myId);
    if (!me) return;
    const input = readInput();
    net.input(input);
    if (snapshot.state !== 'playing' || me.down) {
      ahead = null;
      return;
    }
    // Walk right away instead of waiting for the server, and quietly drift towards its answer.
    const { x, y } = me;
    ahead ??= { x, y, dash: 0, dashCooldown: 0, dashAngle: 0, step: me.step };
    const cooldown = me.dashCooldown;
    Object.assign(me, ahead, { angle: input.angle });
    sim.predict(me, input, dt);
    const off = Math.hypot(x - me.x, y - me.y),
      pull = off > 90 ? 1 : !me.moving ? Math.min(1, dt * 6) : off > 24 ? Math.min(1, dt * 4) : 0;
    me.x += (x - me.x) * pull;
    me.y += (y - me.y) * pull;
    for (const key in ahead) ahead[key] = me[key];
    me.dashCooldown = cooldown;
  }
  function dash() {
    if (net && ahead && !player.held && player.dashCooldown <= 0 && ahead.dash <= 0) {
      const { dx, dy } = readInput();
      ahead.dash = createSim.data.DASH.time;
      ahead.dashAngle = dx || dy ? Math.atan2(dy, dx) : player.angle;
    }
    send('dash');
  }
  function loop(t) {
    const dt = Math.min((t - last) / 1000 || 0, 0.05);
    last = t;
    shake = Math.max(0, shake - dt * 20);
    if (net) updateCoop(dt);
    else updateSolo(dt);
    if (state !== 'title' || inRoom) sync();
    if (state === 'playing' && player) {
      messageTime -= dt;
      updateHints(dt);
      if (!player.down) updateAmbience(dt);
      updateParticles(dt);
    }
    updateSound(dt);
    render();
    if (TOUCH) updateTouchBar();
    $('menu-leave').hidden = !(menu && inRoom);
    requestAnimationFrame(loop);
  }

  // Starting, joining and ending
  const chosenWeapon = () => Number(document.querySelector('.loadout input:checked')?.value) || 0;
  function clearScreen() {
    particles = [];
    decals = [];
    hint = null;
    hintQueue = [];
    build = 0;
    shake = freezeTime = slowTime = messageTime = 0;
    menu = false;
    ahead = null;
    mouse.down = false;
    keys = {};
    touch?.reset();
  }
  function goFullscreen() {
    if (!TOUCH) return;
    // Not every phone allows this. The game also works without it.
    document.documentElement
      .requestFullscreen?.()
      .then(() => window.screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  }
  function startSolo() {
    startAudio();
    goFullscreen();
    clearScreen();
    myId = 0;
    sim = createSim({ emit: handleEvent });
    sim.addPlayer({ id: 0, weapon: chosenWeapon() });
    sim.start();
    state = 'title';
    sync();
  }
  function showScreen(name) {
    for (const id of ['title', 'lobby', 'end']) $('screen-' + id).hidden = id !== name;
    const place = {
      title: $('start'),
      lobby: $(inRoom ? 'lobby-start' : 'lobby-actions'),
      end: $('restart'),
    }[name];
    place.before(loadout);
    overlay.classList.remove('hidden');
  }
  function showEnd() {
    music?.stop();
    build = 0;
    menu = false;
    mouse.down = false;
    touch?.reset();
    const record = !inRoom && saveBest();
    $('end-label').textContent = record ? 'NEW RECORD' : 'END OF THE LINE';
    $('end-result').textContent = `You made it to floor ${pad(floor)}, wave ${pad(wave)}.`;
    $('end-kills').textContent = `${kills} hostiles eliminated.`;
    $('end-best').textContent = inRoom ? '' : bestText();
    $('leave').hidden = !inRoom;
    showScreen('end');
  }
  const lobby = { host: false };
  function showRoom(room) {
    inRoom = true;
    myId = room.id;
    lobby.host = room.host === room.id;
    $('lobby-join').hidden = $('lobby-actions').hidden = true;
    $('lobby-room').hidden = false;
    $('lobby-code').textContent = room.code;
    $('lobby-address').textContent = room.address;
    $('lobby-players').replaceChildren(
      ...room.players.map((p) => {
        const row = document.createElement('li');
        row.textContent = p.name + (p.id === room.id ? ' (YOU)' : p.online ? '' : ' (OFFLINE)');
        row.style.color = UNIFORMS[p.id].name;
        return row;
      }),
    );
    const hostName = room.players.find((p) => p.id === room.host)?.name;
    $('lobby-start').hidden = !lobby.host;
    $('lobby-wait').textContent = lobby.host ? '' : `WAITING FOR ${hostName} TO START`;
    $('restart').hidden = !lobby.host;
    $('end-wait').textContent = lobby.host ? '' : `WAITING FOR ${hostName} TO START AGAIN`;
    if (state === 'title') showScreen('lobby');
  }
  function lobbyError(text) {
    $('lobby-error').textContent = text;
    if (state !== 'title') showMessage(text, 3);
  }
  function backToTitle(text = '') {
    net = null;
    inRoom = false;
    player = null;
    players = [];
    sim = createSim();
    state = 'title';
    clearScreen();
    music?.stop();
    $('restart').hidden = false;
    $('end-wait').textContent = '';
    $('lobby-join').hidden = $('lobby-actions').hidden = false;
    $('lobby-room').hidden = true;
    $('lobby-error').textContent = text;
    showScreen(text ? 'lobby' : 'title');
  }
  function connect() {
    if (net) return net;
    const connection = createNet({
      onRoom: showRoom,
      onEvent: (type, ...args) => {
        // Time cannot stop for one player only.
        if (type !== 'freeze' && type !== 'slow') handleEvent(type, ...args);
      },
      onError(text) {
        if (!inRoom) net = null;
        lobbyError(text);
      },
      onStatus: lobbyError,
      onExpired: () => backToTitle('THAT GAME IS OVER'),
    });
    sim = createSim({ coop: true });
    return (net = connection);
  }
  const me = () => ({ name: $('player-name').value, weapon: chosenWeapon() });
  function enterRoom(go) {
    startAudio();
    goFullscreen();
    clearScreen();
    $('lobby-error').textContent = '';
    try {
      localStorage.setItem('dead-shift-name', $('player-name').value);
    } catch {
      // Without storage the name has to be typed again next time.
    }
    go(connect());
  }
  function leaveRoom() {
    net?.leave();
    backToTitle();
  }
  function playAgain() {
    if (!inRoom) startSolo();
    else if (lobby.host) net.start();
  }
  $('start').onclick = startSolo;
  $('restart').onclick = playAgain;
  $('leave').onclick = $('lobby-leave').onclick = $('menu-leave').onclick = leaveRoom;
  $('together').onclick = () => showScreen('lobby');
  $('lobby-back').onclick = () => showScreen('title');
  $('lobby-create').onclick = () => enterRoom((connection) => connection.create(me()));
  $('lobby-enter').onclick = () =>
    enterRoom((connection) => connection.join($('room-code').value.trim(), me()));
  $('lobby-start').onclick = () => net.start();
  loadout.addEventListener('change', () => inRoom && net.setWeapon(chosenWeapon()));

  function toRoom(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) * W) / r.width,
      y: ((clientY - r.top) * VIEW.h) / r.height + VIEW.y,
    };
  }
  const coords = (e) => Object.assign(mouse, toRoom(e.clientX, e.clientY));
  canvas.addEventListener('mousemove', (e) => {
    const from = { x: mouse.x, y: mouse.y };
    coords(e);
    if (build && mouse.down && state === 'playing') buildAlong(from, mouse);
  });
  function pickTurret(type) {
    mouse.down = false;
    // The rules answer with when a locked turret becomes available.
    if (!sim.unlocked(TURRETS[type])) send('build', type, 0, 0);
    else build = build === type ? 0 : type;
  }
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    build = 0;
  });
  canvas.addEventListener('mousedown', (e) => {
    coords(e);
    if (e.button === 0 && state === 'perk') {
      send('perk', perkAt(mouse.x, mouse.y));
      return;
    }
    if (e.button === 0 && state === 'playing') {
      mouse.down = true;
      if (build) send('build', build, mouse.x, mouse.y);
    }
  });
  // Browsers only allow sound after a tap or click, which a reloaded page has not had yet.
  window.addEventListener('pointerup', () => {
    if (audio || !inRoom) return;
    startAudio();
    music?.start((floor - 1) % floors.length);
  });
  window.addEventListener('mouseup', () => (mouse.down = false));
  window.addEventListener('blur', () => {
    mouse.down = false;
    keys = {};
    touch?.reset();
    if (state === 'playing' && !inRoom) state = 'paused';
  });
  function toggleMenu() {
    if (inRoom) menu = !menu;
    else if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
  }
  window.addEventListener('keydown', (e) => {
    // Typing a name or room code is not playing.
    if (e.target.matches?.('input:not([type=radio])')) {
      if (e.key === 'Enter') $(e.target.id === 'room-code' ? 'lobby-enter' : 'lobby-create').click();
      return;
    }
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
        playAgain();
      } else if (state === 'playing') send('skip');
    }
    if (k === ' ' && state === 'playing') dash();
    if (state === 'perk' && k.length === 1 && '123'.includes(k)) {
      send('perk', Number(k) - 1);
      return;
    }
    if (state === 'playing') {
      const actions = { q: ['swap'], r: ['reload'], e: ['upgrade'], 6: ['hire'] };
      if (actions[k]) send(...actions[k]);
      if (k === 'q') build = 0;
      if (k === 'f') send('improve', mouse.x, mouse.y);
      if (k === 'x') send('sell', mouse.x, mouse.y);
      if (k.length === 1 && '12345'.includes(k)) pickTurret(Number(k));
    }
    if (k === 'escape') {
      if (build) build = 0;
      else toggleMenu();
    }
  });
  window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false));

  // Phone buttons
  let buildOpen = false;
  function setText(id, value) {
    const element = $(id);
    if (element.textContent !== value) element.textContent = value;
  }
  function updateTouchBar() {
    const playing = Boolean(player) && (state === 'playing' || state === 'paused');
    $('touch-bar').hidden = !playing || state === 'paused' || menu;
    if (!playing) return;
    const waiting = phase !== 'wave' && phase !== 'bossfight',
      left = phase === 'wave' && waveTimer < Infinity ? '  ' + Math.max(0, Math.ceil(waveTimer)) + 's' : '',
      selected = !build && turretAtCursor();
    setText('t-health', Math.max(0, Math.ceil(player.hp)) + ' / ' + player.max);
    $('t-health').style.setProperty('--full', clamp(player.hp / player.max, 0, 1) * 100 + '%');
    setText(
      't-floor',
      'FLOOR ' + floor + '  ·  ' + (phase === 'bossfight' ? 'BOSS' : 'WAVE ' + wave + '/3') + left,
    );
    setText('t-scrap', '◆ ' + scrap);
    setText('t-skip', 'START NOW  ' + Math.max(0, Math.ceil(phaseTimer)));
    $('t-skip').hidden = !waiting;
    const { mag, name } = weapons[weapon];
    setText('t-swap', name + (mag ? ' ' + (player.reload > 0 ? '…' : player.ammo[weapon]) : ''));
    setText('t-gun', 'GUN + ◆' + sim.upgradeCost(player));
    $('t-gun').hidden = !sim.unlocked(GUN_UPGRADE);
    $('t-dash').classList.toggle('waiting', player.dashCooldown > 0);
    $('t-build').hidden = !sim.unlocked(TURRETS[1]);
    setText('t-build', buildOpen ? 'DONE' : 'BUILD');
    $('t-tools').hidden = !buildOpen;
    if (buildOpen)
      for (const button of $('t-tools').children) {
        const type = Number(button.dataset.tool),
          tool = type === 6 ? BOT : TURRETS[type],
          full = type === 6 && bots.length >= BOT.max,
          price = type === 6 ? sim.botPrice() : sim.turretPrice(type),
          label = (type === 6 ? 'BOT' : tool.name) + '\n' + (full ? 'MAX' : '◆' + price);
        button.hidden = !sim.unlocked(tool);
        if (button.textContent !== label) button.textContent = label;
        button.classList.toggle('chosen', build === type);
        button.classList.toggle('poor', full || scrap < price);
      }
    $('t-turret').hidden = !selected;
    if (!selected) return;
    const fix =
      selected.hp < selected.max
        ? 'FIX ◆' + sim.repairCost(selected)
        : selected.level >= TURRET_MAX_LEVEL
          ? 'MAX LEVEL'
          : 'LEVEL UP ◆' + sim.turretUpgradeCost(selected);
    setText('t-fix', fix);
    setText('t-sell', 'SELL ◆' + sim.sellValue(selected));
  }
  function setUpTouch() {
    document.body.classList.add('touch');
    canvas.height = VIEW.h;
    mouse.x = mouse.y = -99;
    let from = null;
    touch = createTouch({
      area: $('touch-area'),
      isBuilding: () => Boolean(build) && state === 'playing',
      onTap(x, y) {
        const spot = toRoom(x, y);
        if (state === 'perk') send('perk', perkAt(spot.x, spot.y));
        else if (state === 'paused' || menu) toggleMenu();
        else Object.assign(mouse, spot);
      },
      onBuild(x, y, first) {
        const spot = toRoom(x, y);
        if (first) send('build', build, spot.x, spot.y);
        else buildAlong(from, spot);
        from = spot;
        Object.assign(mouse, spot);
      },
    });
    const press = (id, action) =>
      $(id).addEventListener(
        'touchstart',
        (e) => {
          if (e.cancelable) e.preventDefault();
          action(e);
        },
        { passive: false },
      );
    press('t-dash', dash);
    press('t-swap', () => send('swap'));
    press('t-gun', () => send('upgrade'));
    press('t-skip', () => send('skip'));
    press('t-menu', toggleMenu);
    press('t-fix', () => send('improve', mouse.x, mouse.y));
    press('t-sell', () => send('sell', mouse.x, mouse.y));
    press('t-build', () => {
      buildOpen = !buildOpen;
      build = 0;
      mouse.x = mouse.y = -99;
    });
    press('t-tools', (e) => {
      const type = Number(e.target.dataset.tool);
      if (type === 6) send('hire');
      else if (type) pickTurret(type);
    });
  }
  if (TOUCH) setUpTouch();

  if (best) $('best').textContent = bestText();
  try {
    $('player-name').value = localStorage.getItem('dead-shift-name') || '';
  } catch {
    // The name field simply starts empty.
  }
  // Co-op only works when the page comes from server.js.
  fetch('/api/info')
    .then((response) => response.json())
    .then(({ coop }) => {
      if (!coop) return;
      $('together').hidden = false;
      const code = new URL(location.href).searchParams.get('room');
      if (connect().resume()) return;
      net = null;
      sim = createSim();
      if (!code) return;
      $('room-code').value = code;
      showScreen('lobby');
    })
    .catch(() => {});
  drawFloor();
  requestAnimationFrame(loop);
})();
