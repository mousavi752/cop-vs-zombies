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
  let perkChoices = [],
    perkOpenedAt = 0,
    growlTimer = 3,
    heartTimer = 0;
  const loadout = document.querySelector('.loadout');
  const weapons = [
    { name: 'PISTOL', rate: 0.37, damage: 16, speed: 560, color: '#f7d58d' },
    { name: 'UZI', rate: 0.105, damage: 6, speed: 610, color: '#f6c477' },
    { name: 'BAT', rate: 0.48, damage: 42, speed: 0, color: '#e8d2a0' },
  ];
  const floors = [
    {
      name: 'THE HOLDING CELLS',
      boss: 'THE WARDEN',
      theme: 'cells',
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
    normal: { hp: 68, speed: 37, damage: 12, r: 14, scrap: 10, color: '#778c66' },
    fast: { hp: 40, speed: 61, damage: 9, r: 11, scrap: 8, color: '#9aa979' },
    spitter: { hp: 52, speed: 40, damage: 10, r: 13, scrap: 14, color: '#7d6b94' },
    exploder: { hp: 60, speed: 54, damage: 26, r: 15, scrap: 12, color: '#b0673f' },
    boss: { hp: 530, speed: 31, damage: 22, r: 28, scrap: 75, color: '#9c745a' },
  };
  const perks = [
    { id: 'pierce', name: 'PIERCING ROUNDS', text: ['Your bullets pass', 'through 1 more zombie'], max: 3 },
    { id: 'rate', name: 'QUICK HANDS', text: ['Attack 15% faster', 'with every weapon'], max: 3 },
    { id: 'power', name: 'HEAVY HITTER', text: ['+20% damage', 'with every weapon'], max: 3 },
    { id: 'leech', name: 'BLOOD PAY', text: ['Heal 1 health', 'for every kill'], max: 3 },
    { id: 'health', name: 'THICK SKIN', text: ['+25 max health', 'and heal 25 now'], max: 3 },
    { id: 'scrap', name: 'SCAVENGER', text: ['+25% scrap, collected', 'from further away'], max: 3 },
    { id: 'speed', name: 'FAST BOOTS', text: ['Move 10% faster', ''], max: 3 },
    { id: 'dash', name: 'LIGHT FEET', text: ['Dash recharges', '25% faster'], max: 3 },
  ];
  const PERK_CARD = { w: 250, h: 190, gap: 25, y: 215 },
    PERK_LOCK = 600;
  const DASH = { speed: 620, time: 0.16, cooldown: 1.6 },
    LUNGE = { range: 150, windup: 0.45, speed: 330, time: 0.35 },
    BLAST = { radius: 78, trigger: 46, fuse: 0.6 };
  const rand = (a, b) => a + Math.random() * (b - a),
    clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const SWING_TIME = 0.16;
  const puddles = Array.from({ length: 7 }, (_, i) => ({
    ...floorSpot(i + 200),
    r: 24 + scatter(i + 300) * 26,
  }));
  function reset() {
    startAudio();
    const selected = loadout.querySelector('input:checked');
    weapon = selected ? Number(selected.value) : 0;
    weaponLevels = [1, 1, 1];
    player = {
      x: W / 2,
      y: H / 2,
      hp: 100,
      max: 100,
      scrap: 80,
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
      perks: Object.fromEntries(perks.map((p) => [p.id, 0])),
    };
    enemies = [];
    bullets = [];
    particles = [];
    pickups = [];
    towers = [];
    decals = [];
    floor = 1;
    wave = 1;
    kills = 0;
    build = 0;
    timer = 0;
    shake = 0;
    mouse.down = false;
    state = 'playing';
    overlay.classList.add('hidden');
    beginWave();
  }

  // Sound: everything is synthesized, so there are no audio files to load.
  let audio = null,
    master = null,
    noiseBuffer = null,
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
    master.connect(audio.destination);
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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
  function beginWave() {
    phase = 'wave';
    spawnQueue = 4 + floor * 2 + wave * 2;
    spawnTimer = 1;
    announce('FLOOR 0' + floor + '  /  WAVE 0' + wave);
  }

  function openPerks() {
    const available = perks.filter((p) => player.perks[p.id] < p.max);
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
    state = 'playing';
    play('perk');
    announce(perk.name, 1.5);
  }
  function skipBreak() {
    if (phase === 'break' || phase === 'transition') phaseTimer = 0;
  }
  function heal(n) {
    player.hp = Math.min(player.max, player.hp + n);
  }
  function hurtPlayer(n) {
    if (state !== 'playing' || player.inv > 0) return;
    player.hp -= n;
    player.inv = 0.65;
    shake = 6;
    particlesAt(player.x, player.y, '#db7259', 10);
    play('hurt');
    if (player.hp <= 0) end(false);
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
      speed = 145 * (1 + player.perks.speed * 0.1);
    let vx = (dx / len) * speed,
      vy = (dy / len) * speed;
    if (player.dash > 0) {
      vx = Math.cos(player.dashAngle) * DASH.speed;
      vy = Math.sin(player.dashAngle) * DASH.speed;
    }
    player.x = clamp(player.x + vx * dt, arena.x + 12, arena.x + arena.w - 12);
    player.y = clamp(player.y + vy * dt, arena.y + 12, arena.y + arena.h - 12);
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
    return {
      hp: Math.round(base.hp * (1 + n * (boss ? 0.16 : 0.13))),
      speed: base.speed + n * (boss ? 0.5 : 1),
      damage: Math.round(base.damage * (1 + n * 0.06)),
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
      step: rand(0, 6),
    };
  }
  // Spitters join from wave 2 and exploders from wave 3, so each threat is met on its own first.
  function pickEnemyType() {
    const n = waveStrength(),
      roll = Math.random();
    const exploder = n >= 2 ? 0.14 : 0,
      spitter = n >= 1 ? 0.16 : 0,
      fast = 0.2 + floor * 0.05;
    if (roll < exploder) return 'exploder';
    if (roll < exploder + spitter) return 'spitter';
    return roll < exploder + spitter + fast ? 'fast' : 'normal';
  }
  function spawnEnemy(boss = false) {
    let side = Math.floor(rand(0, 4)),
      x =
        side === 0
          ? arena.x + 10
          : side === 1
            ? arena.x + arena.w - 10
            : rand(arena.x + 15, arena.x + arena.w - 15),
      y =
        side === 2
          ? arena.y + 10
          : side === 3
            ? arena.y + arena.h - 10
            : rand(arena.y + 15, arena.y + arena.h - 15);
    if (dist({ x, y }, player) < 160) {
      x = player.x < W / 2 ? arena.x + arena.w - 15 : arena.x + 15;
      y = rand(arena.y + 20, arena.y + arena.h - 20);
    }
    enemies.push(makeEnemy(boss ? 'boss' : pickEnemyType(), x, y));
    if (boss) play('boss');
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
    return 45 + (weaponLevels[weapon] - 1) * 25;
  }
  function upgradeWeapon() {
    let level = weaponLevels[weapon],
      cost = upgradeCost();
    if (level >= 5) {
      announce(weapons[weapon].name + ' IS MAX LEVEL', 1.5);
      return;
    }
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
        w.damage * (1 + (weaponLevels[weapon] - 1) * 0.25) * (1 + player.perks.power * 0.2),
      );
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
        if (d < 68 + e.r && Math.abs(diff) < 0.85) {
          damage(e, shotDamage, a);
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
    shake = 1.5;
  }
  function damage(e, n, a) {
    if (e.dead) return;
    // Bosses barely flinch, otherwise rapid fire pins them in place.
    const knockback = e.type === 'boss' ? 0.5 : 4;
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
    heal(player.perks.leech);
    play('kill');
    pickups.push({
      x: e.x,
      y: e.y,
      value: Math.round(enemyTypes[e.type].scrap * (1 + player.perks.scrap * 0.25)),
      life: 20,
    });
    decals.push({ x: e.x, y: e.y, r: rand(8, 18) });
    if (decals.length > 45) decals.shift();
    particlesAt(e.x, e.y, '#a5b57a', 12);
    shake = e.type === 'boss' ? 8 : 2;
    if (e.type === 'exploder') explode(e);
  }
  function explode(e) {
    play('explode');
    shake = 9;
    particlesAt(e.x, e.y, '#f0944d', 26);
    particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.25, color: '#ffbe78', ring: true });
    for (const other of enemies)
      if (!other.dead && dist(e, other) < BLAST.radius + other.r)
        damage(other, e.damage * 3, Math.atan2(other.y - e.y, other.x - e.x));
    if (dist(e, player) < BLAST.radius) hurtPlayer(e.damage);
  }

  function chase(e, a, speed, dt) {
    e.x += Math.cos(a) * speed * dt;
    e.y += Math.sin(a) * speed * dt;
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
    if (d < LUNGE.range && e.special <= 0) {
      e.windup = LUNGE.windup;
      e.special = rand(2.5, 4);
      return;
    }
    if (d > e.r + 12) chase(e, a, e.speed, dt);
  }
  function moveSpitter(e, a, d, dt) {
    if (d > 240) chase(e, a, e.speed, dt);
    else if (d < 160) chase(e, a + Math.PI, e.speed, dt);
    if (d < 340 && e.special <= 0) {
      e.special = rand(2, 3);
      play('spit');
      bullets.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * 210,
        vy: Math.sin(a) * 210,
        damage: e.damage,
        life: 2.2,
        color: '#b7e06a',
        friendly: false,
      });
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
    if (d < BLAST.trigger) {
      e.fuse = BLAST.fuse;
      play('fuse');
      return;
    }
    chase(e, a, e.speed, dt);
  }
  function moveEnemy(e, a, d, dt) {
    if (e.type === 'fast') moveRunner(e, a, d, dt);
    else if (e.type === 'spitter') moveSpitter(e, a, d, dt);
    else if (e.type === 'exploder') moveExploder(e, a, d, dt);
    else if (d > e.r + 12) chase(e, a, e.speed, dt);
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
    for (const e of enemies) {
      e.x = clamp(e.x, arena.x + 10, arena.x + arena.w - 10);
      e.y = clamp(e.y, arena.y + 10, arena.y + arena.h - 10);
    }
  }
  function updateBullets(dt) {
    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.x < arena.x || b.x > arena.x + arena.w || b.y < arena.y || b.y > arena.y + arena.h) b.life = 0;
      if (b.life <= 0) continue;
      if (!b.friendly) {
        if (dist(b, player) < 15 && player.inv <= 0) {
          b.life = 0;
          hurtPlayer(b.damage);
        }
        continue;
      }
      for (const e of enemies) {
        if (e.dead || b.struck.includes(e) || dist(b, e) >= e.r + 3) continue;
        damage(e, b.damage, Math.atan2(b.vy, b.vx));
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
      heartTimer = 0.95;
      play('heart');
    }
  }

  function place() {
    let cost = build === 1 ? 60 : 100;
    if (player.scrap < cost) {
      announce('NOT ENOUGH SCRAP', 1.2);
      return;
    }
    let x = Math.round(mouse.x / 24) * 24,
      y = Math.round(mouse.y / 24) * 24;
    if (
      x < arena.x + 20 ||
      x > arena.x + arena.w - 20 ||
      y < arena.y + 20 ||
      y > arena.y + arena.h - 20 ||
      dist({ x, y }, player) < 30 ||
      towers.some((t) => dist(t, { x, y }) < 38)
    ) {
      announce('CAN’T BUILD THERE', 1.2);
      return;
    }
    player.scrap -= cost;
    towers.push({ x, y, type: build, fire: 0, angle: 0 });
    play('build');
    particlesAt(x, y, '#f1bc72', 10);
    build = 0;
  }
  function update(dt) {
    if (state !== 'playing') return;
    timer += dt;
    messageTime -= dt;
    player.fire -= dt;
    player.flash -= dt;
    player.swing -= dt;
    player.inv -= dt;
    movePlayer(dt);
    updateAmbience(dt);
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    if (mouse.down && !build && player.fire <= 0) fire();
    if (state !== 'playing') return;
    if (phase === 'wave') {
      spawnTimer -= dt;
      if (spawnQueue > 0 && spawnTimer <= 0) {
        spawnEnemy();
        spawnQueue--;
        spawnTimer = rand(0.8, 1.5);
      }
      if (spawnQueue === 0 && enemies.length === 0) {
        if (wave < 3) {
          phase = 'break';
          phaseTimer = 7;
          heal(12);
          play('clear');
          announce('WAVE CLEAR  /  +12 HEALTH', 3);
          openPerks();
          return;
        } else {
          phase = 'boss';
          phaseTimer = 3;
          announce('WARNING  /  ' + floors[floor - 1].boss, 3);
        }
      }
    } else if (phase === 'break') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        wave++;
        beginWave();
      }
    } else if (phase === 'boss') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        spawnEnemy(true);
        phase = 'bossfight';
      }
    } else if (phase === 'bossfight' && enemies.length === 0) {
      if (floor === 3) {
        end(true);
        return;
      }
      phase = 'transition';
      phaseTimer = 5;
      heal(35);
      player.scrap += 50;
      play('clear');
      announce('FLOOR CLEAR  /  +35 HEALTH +50 SCRAP', 4);
      openPerks();
      return;
    } else if (phase === 'transition') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        floor++;
        wave = 1;
        bullets = [];
        for (const p of pickups) player.scrap += p.value;
        pickups = [];
        beginWave();
      }
    }
    for (const e of enemies) {
      if (e.dead) continue;
      e.hit -= dt;
      e.attack -= dt;
      e.spawn -= dt;
      e.special -= dt;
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
    for (const t of towers) {
      t.fire -= dt;
      let target = null,
        best = t.type === 1 ? 220 : 260;
      for (const e of enemies) {
        if (e.dead) continue;
        let d = dist(t, e);
        if (d < best) {
          best = d;
          target = e;
        }
      }
      if (target) {
        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        if (t.fire <= 0) {
          t.fire = t.type === 1 ? 0.65 : 1.15;
          if (t.type === 1)
            bullets.push({
              x: t.x,
              y: t.y,
              vx: Math.cos(t.angle) * 430,
              vy: Math.sin(t.angle) * 430,
              damage: 28,
              life: 1,
              color: '#f7bd78',
              friendly: true,
              pierce: 0,
              struck: [],
            });
          play(t.type === 1 ? 'cannon' : 'laser');
          if (t.type === 2) {
            damage(target, 45, t.angle);
            particles.push({
              x: t.x,
              y: t.y,
              tx: target.x,
              ty: target.y,
              life: 0.13,
              color: '#80e4df',
              beam: true,
            });
          }
        }
      }
    }
    updateBullets(dt);
    if (state !== 'playing') return;
    enemies = enemies.filter((e) => !e.dead);
    for (const p of pickups) {
      p.life -= dt;
      if (dist(p, player) < 25 + player.perks.scrap * 25) {
        play('pickup');
        player.scrap += p.value;
        p.life = 0;
        particlesAt(p.x, p.y, '#f2c65c', 4);
      }
    }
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
    particles = particles.filter((p) => p.life > 0);
  }
  function end(win) {
    state = 'end';
    mouse.down = false;
    overlay.classList.remove('hidden');
    overlay.innerHTML = `<div class="intro"><div class="eyebrow">${win ? 'SHIFT COMPLETE' : 'END OF THE LINE'}</div><h2>${win ? 'YOU MADE IT<br><em>OUT ALIVE.</em>' : 'THE BASEMENT<br><em>WON THIS TIME.</em>'}</h2><p>${win ? 'All three floors are clear. That paperwork can wait.' : 'The dead got the better of you on floor 0' + floor + '.'}<br>${kills} hostiles eliminated.</p><button id="restart">CLOCK IN AGAIN <span>→</span></button><div class="intro-foot">PRESS ENTER TO RESTART</div></div>`;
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
    ctx.drawImage((floorArt[floor] ??= buildFloorArt(floor - 1)), 0, 0);
    ctx.fillStyle = floors[floor - 1].palette.stain;
    for (const d of decals) {
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, 7);
      ctx.fill();
      ctx.fillRect(d.x + d.r * 0.8, d.y - d.r * 0.5, 4, 3);
      ctx.fillRect(d.x - d.r * 1.2, d.y + d.r * 0.3, 5, 4);
    }
    if (floors[floor - 1].theme === 'drain') drawRipples();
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
    return e.type === 'boss' ? 1.8 : 1;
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
    if (e.type === 'boss') parts.push([-10, -16, 20, 4, '#483b34'], [-6, -20, 12, 4, '#6d5040']);
    posed(e, () => drawParts(parts));
  }
  // The parts of an enemy that shine through the dark.
  function drawEnemyGlow(e) {
    const look = lookOffset(e);
    posed(e, () => {
      glow(-5 + look, -7, 8, '#ff5a3c', 0.32);
      glow(5 + look, -7, 8, '#ff5a3c', 0.32);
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
  function drawTower(t) {
    const cannon = t.type === 1,
      kick = towerFlash(t) ? -4 : 0;
    drawShadow(t.x, t.y + 12, 18);
    ctx.save();
    ctx.translate(t.x, t.y);
    drawParts([
      [-14, -14, 28, 28, '#2c3a36'],
      [-10, -10, 20, 20, cannon ? '#a78354' : '#478d88'],
    ]);
    ctx.rotate(t.angle);
    drawParts([[kick, -4, 21, 8, cannon ? '#d3ba83' : '#9ce4d9']]);
    ctx.restore();
    rect(t.x - 4, t.y - 4, 8, 8, '#34423a');
  }
  function towerFlash(t) {
    return t.fire > (t.type === 1 ? 0.65 : 1.15) - 0.08;
  }

  // Lighting: a dark sheet covers the room, every light rubs a hole in it, then adds its own color.
  const LIGHT_SCALE = 0.5,
    CONE_RANGE = 430,
    glowSprites = {};
  let lightLayer = null,
    coneSprite = null,
    vignette = null;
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
    const { lamps, palette } = floors[floor - 1];
    lamps.forEach(([x, y], i) => {
      const flicker = 0.92 + Math.sin(last / 90 + i * 5) * 0.03 + Math.sin(last / 730 + i * 2) * 0.05;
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
    for (const t of towers) {
      const firing = towerFlash(t);
      add(t.x, t.y, firing ? 110 : 60, t.type === 1 ? '#ffc46b' : '#6fe8e0', 0.55, firing ? 0.35 : 0.12);
    }
    for (const p of pickups) add(p.x, p.y, 28, '#ffcb5c', 0.6, 0.35);
    for (const b of bullets)
      if (b.friendly) add(b.x, b.y, 24, b.color, 0.4, 0.3);
      else add(b.x, b.y, 42, '#a8ff4d', 0.65, 0.4);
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
  function drawCone(g, alpha) {
    g.save();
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
    g.fillStyle = floors[floor - 1].palette.dark;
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
      ctx.arc(p.x, p.y, BLAST.radius * (1 - (p.life / 0.25) * 0.6), 0, 7);
      ctx.stroke();
    } else rect(p.x, p.y, p.size, p.size, p.color);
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
    for (const t of towers) drawTower(t);
    // Lower on screen means closer to the viewer, so draw from top to bottom.
    const figures = player ? [...enemies, player] : [...enemies];
    figures.sort((a, b) => a.y - b.y);
    for (const f of figures) f === player ? drawPlayer() : drawEnemy(f);
    drawLighting();
    for (const e of enemies) drawEnemyGlow(e);
    for (const e of enemies) drawHealthBar(e);
    if (floors[floor - 1].theme === 'boiler') drawEmbers();
    for (const b of bullets) {
      if (b.friendly) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        rect(-9, -1, 9, 2, b.color + '88');
        rect(-3, -2, 7, 4, b.color);
        ctx.restore();
      } else {
        rect(b.x - 6, b.y - 6, 12, 12, '#4e6b2c');
        rect(b.x - 4, b.y - 4, 8, 8, b.color);
      }
    }
    for (const p of particles) drawParticle(p);
    if (build && state === 'playing') {
      ctx.globalAlpha = 0.6;
      rect(mouse.x - 14, mouse.y - 14, 28, 28, build === 1 ? '#e8bf80' : '#7de4df');
      ctx.globalAlpha = 1;
      text('CLICK TO PLACE  ·  ESC TO CANCEL', W / 2, arena.y + 25, 12, '#f3d09a', 'center');
    }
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
    text('FLOOR 0' + floor, 300, 22, 11, '#e3a65e');
    text(floors[floor - 1].name, 300, 40, 13, '#e8e4d1');
    text(
      phase === 'bossfight'
        ? 'BOSS FIGHT'
        : phase === 'break'
          ? 'NEXT WAVE IN ' + Math.ceil(phaseTimer)
          : phase === 'transition'
            ? 'NEXT FLOOR IN ' + Math.ceil(phaseTimer)
            : 'WAVE 0' + wave + ' / 03',
      570,
      34,
      12,
      '#d4d7c3',
      'center',
    );
    if (phase === 'break' || phase === 'transition')
      text('ENTER TO START NOW', 570, 50, 9, '#e3a65e', 'center');
    text('◆ ' + player.scrap, 915, 35, 16, '#efc477', 'right');
    text('SCRAP', 915, 19, 9, '#9da694', 'right');
    rect(0, 555, W, 45, '#1b241e');
    rect(0, 555, W, 2, '#59634e');
    text('[ Q ]', 22, 582, 12, '#e9a963');
    text(weapons[weapon].name + ' LV ' + weaponLevels[weapon], 75, 582, 12, '#f0ebd6');
    text('R UPGRADE / ' + (weaponLevels[weapon] >= 5 ? 'MAX' : upgradeCost()), 240, 582, 10, '#e9a963');
    text('1 CANNON / 60', 450, 582, 10, build === 1 ? '#f5c27e' : '#b8c2ac');
    text('2 LASER / 100', 640, 582, 10, build === 2 ? '#9be7df' : '#b8c2ac');
    text('KILLS ' + kills, 920, 582, 11, '#96a18e', 'right');
    if (messageTime > 0) {
      ctx.globalAlpha = Math.min(1, messageTime * 2);
      rect(W / 2 - 210, 95, 420, 38, '#1c2721');
      text(message, W / 2, 119, 14, '#f0cb8b', 'center');
      ctx.globalAlpha = 1;
    }
    if (state === 'perk') drawPerks();
    if (state === 'paused') {
      rect(0, 0, W, H, '#101712bb');
      text('PAUSED', W / 2, H / 2, 30, '#f1e9d1', 'center');
      text('PRESS ESC TO RESUME', W / 2, H / 2 + 30, 12, '#b7c0ad', 'center');
    }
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
        'LEVEL ' + (player.perks[perk.id] + 1) + ' / ' + perk.max,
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
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  function coords(e) {
    let r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) * W) / r.width;
    mouse.y = ((e.clientY - r.top) * H) / r.height;
  }
  canvas.addEventListener('mousemove', coords);
  canvas.addEventListener('mousedown', (e) => {
    coords(e);
    if (e.button === 0 && state === 'perk') {
      choosePerk(perkAt(mouse.x, mouse.y));
      return;
    }
    if (e.button === 0 && state === 'playing') {
      if (build) place();
      else mouse.down = true;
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
    if (state === 'perk' && '123'.includes(k)) {
      choosePerk(Number(k) - 1);
      return;
    }
    if (k === 'q' && state === 'playing') {
      weapon = (weapon + 1) % 3;
      build = 0;
      announce(weapons[weapon].name + ' EQUIPPED', 1);
    }
    if (k === 'r' && state === 'playing') upgradeWeapon();
    if ((k === '1' || k === '2') && state === 'playing') {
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
  drawFloor();
  requestAnimationFrame(loop);
})();
