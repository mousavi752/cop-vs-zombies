// Generated soundtrack: hard techno with rave melodies and a guitar layer.
// Songs are shuffled. Each one plays through once, then the next takes over, and none returns until all have played.
// An intensity value from 0 to 1 adds layers, brightness and speed.
//
// Patterns have 16 steps. '.' is a rest, 'x' is a hit, 'o' is an open hat, and '-' holds the note before it.
// Notes are base 36 digits (0-9, then a-z) in semitones: above the song's root for `hook` and `lead`, above the
// bar's root for `bass`, `acid` and `strum`. A `strum` digit is a guitar power chord.
// Every song is 8 bars long and plays in four sections: drive, drop, build, drop.
const SECTIONS = ['drive', 'drop', 'build', 'drop'];
const TRACKS = [
  {
    // The Holding Cells: a pounding rave anthem in C sharp minor.
    bpm: [144, 158],
    swing: 0,
    root: 34.65,
    roots: [0, -4, 3, -2, 0, -4, 3, -2],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [3, 7, 10, 15],
      [2, 5, 10, 14],
    ],
    strum: '..0-..0-..0-..0-',
    bass: ['.000.000.000.00c'],
    acid: '0.0c.0o.0c0.7.c0',
    stab: '..x..x....x..x..',
    hook: ['c..7..f.e..c..7.', 'c..8..f.e..c..8.', 'a..7..f.e..a..7.', 'a..5..e.c..a..5.'],
    lead: [
      'j-----h-f---e-c-',
      'f---------c-e-f-',
      'j-----h-f---h-j-',
      'h-----e---------',
      'o-----m-j---h-f-',
      'k-----j-f-------',
      'm-----j-f---h-j-',
      'h---j-h-e---a---',
    ],
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.o.x.o.x.o.x.ox',
    metal: '................',
  },
  {
    // The Drainage: dark acid techno in B minor that keeps leaning on the half step.
    bpm: [142, 158],
    swing: 0.06,
    root: 30.87,
    roots: [0, -4, -2, 0, 0, -4, -2, 1],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [2, 5, 10, 14],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [2, 5, 10, 14],
      [1, 5, 8, 13],
    ],
    strum: '0-....0-..0-....',
    bass: ['..0c..00..0c.0c0'],
    acid: '0c.0.c0.0o.0c.7.',
    stab: 'x..x....x..x..x.',
    hook: [
      'c.d.c...7.8.7...',
      'c.f.c...8.a.8...',
      'a.e.a...5.7.5...',
      'c.d.c...7.8.7.3.',
      'c.d.c...7.8.7...',
      'c.f.c...8.a.8...',
      'a.e.a...5.7.5...',
      'd.h.d...8.a.8.5.',
    ],
    lead: [
      'c-c-..f-h-f-c---',
      'k---j-h-f-----c-',
      'e-e-..h-j-h-e---',
      'j-----h-f---c---',
      'c-c-..f-h-f-j---',
      'o---m-k-f-----k-',
      'm---k-h-e---h---',
      'p---k---h---d---',
    ],
    kick: 'x...x...x...x.x.',
    snare: '....x..x.x..x...',
    hat: 'xxoxxxoxxxoxxxoo',
    metal: '..............x.',
  },
  {
    // The Boiler Room: flat-out rave techno in C minor, hammered on steel.
    bpm: [150, 166],
    swing: 0,
    root: 32.7,
    roots: [0, 0, -4, -2, 0, 0, 5, 7],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [2, 5, 10, 14],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 5, 8, 12],
      [2, 5, 7, 11],
    ],
    strum: '..0-..0---..0-0-',
    bass: ['.0c0.0c0.0c0.0cc', '.0c0.0c0.0c0.c7c'],
    acid: '0.c00.c00.o0c.7c',
    stab: 'x..x..x...x..x..',
    hook: [
      'c.jcf.jcc.jcf.h.',
      'c.jcf.jcc.jcf.h.',
      'c.kcf.kcc.kcf.h.',
      'a.hae.haa.hae.h.',
      'c.jcf.jcc.jcf.h.',
      'c.jcf.jcc.jcf.h.',
      'c.hck.hcc.hck.h.',
      'b.jbe.jbb.jbe.h.',
    ],
    lead: [
      'c---f-c-j-----h-',
      'f---e-c-7-------',
      'c---f-c-k-----j-',
      'h---f-e-h---j---',
      'o---m-j-f-----h-',
      'j---h-f-c-------',
      'h-h-.h.h-.f-h-k-',
      'j-j-.j.j-.n-q---',
    ],
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.o.x.o.x.o.x.o.',
    metal: 'x..x..x...x..x..',
  },
  {
    // Riot Line: broken-beat rave in E minor with slow two-bar chords.
    bpm: [140, 154],
    swing: 0,
    root: 41.2,
    roots: [0, 0, -4, -4, 3, 3, -2, -2],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [0, 3, 8, 12],
      [3, 7, 10, 15],
      [3, 7, 10, 15],
      [2, 5, 10, 14],
      [2, 5, 10, 14],
    ],
    strum: '0--0--0-....0-0-',
    bass: ['0--0--0-..0.0-c-'],
    acid: '0..c..0.7..c.0a.',
    stab: '....x..x....x...',
    hook: [
      'c..j..f.c..f..j.',
      'c..j..f.c..a..7.',
      'c..k..f.c..f..k.',
      'c..k..f.c..8..c.',
      'f..m..j.f..j..m.',
      'f..m..j.f..a..f.',
      'e..m..h.e..h..m.',
      'e..m..h.a..e..h.',
    ],
    lead: [
      'c---j---h-f-e-f-',
      'c---------7-a---',
      'c---k---j-h-f-h-',
      'f-------c---8---',
      'j---m---j-h-f---',
      'j-------f---a---',
      'h---m---k-j-h---',
      'e-------h-e-a---',
    ],
    kick: 'x.....x...x...x.',
    snare: '....x..x.x..x...',
    hat: 'x.x.x.o.x.x.x.o.',
    metal: '................',
  },
  {
    // Contraband: a snaking F sharp melody with a major third over a flat second.
    bpm: [146, 160],
    swing: 0,
    root: 46.25,
    roots: [0, 0, 1, 0, 0, 0, 1, -2],
    chords: [
      [0, 4, 7, 12],
      [0, 4, 7, 12],
      [1, 5, 8, 13],
      [0, 4, 7, 12],
      [0, 4, 7, 12],
      [0, 4, 7, 12],
      [1, 5, 8, 13],
      [1, 5, 10, 13],
    ],
    strum: '..0-..00..0-..0-',
    bass: ['..00..00..00..0c'],
    acid: '0.0c.00.c.0.0c0.',
    stab: '..x...x...x..x..',
    hook: [
      'c.d.g.d.c...7.8.',
      'c.d.g.h.g.d.c...',
      'd.h.k.h.d...8.d.',
      'g.d.c...7.8.7...',
      'c.d.g.d.c...7.8.',
      'j.h.g.h.g.d.c...',
      'k.j.h.d.h...d...',
      'm.k.h.d.a...d...',
    ],
    lead: [
      'g---h-g-d-c-----',
      'j---k-j-h-g-----',
      'k---j-h-d---h---',
      'g-d-c-------7---',
      'o---m-k-j---g---',
      'j-k-j-h-g-h-j---',
      'k-m-k-h-d---k---',
      'm---h---d-h-d---',
    ],
    kick: 'x...x...x...x...',
    snare: '....x..x....x.x.',
    hat: 'x.oxx.o.x.oxx.o.',
    metal: '...x......x.....',
  },
  {
    // First Light: soaring, hopeful trance in D minor. The bass only plays off the beat.
    bpm: [138, 152],
    swing: 0,
    root: 36.71,
    roots: [-4, -2, 0, 0, -4, -2, 3, 7],
    chords: [
      [0, 3, 8, 12],
      [2, 5, 10, 14],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [2, 5, 10, 14],
      [3, 7, 10, 15],
      [2, 7, 11, 14],
    ],
    strum: '0-------0-----0-',
    bass: ['..0-..0-..0-..0-'],
    acid: '0.c.7.c.0.c.7.c.',
    stab: 'x..x..x..x..x.x.',
    hook: [
      'c.f.k.f.c.f.k.f.',
      'a.e.h.e.a.e.h.e.',
      'c.f.j.f.c.f.j.f.',
      'c.f.j.o.j.f.c.f.',
      'c.f.k.f.c.f.k.f.',
      'a.e.h.m.h.e.a.e.',
      'a.f.j.m.j.f.a.f.',
      'b.e.j.n.j.e.b.e.',
    ],
    lead: [
      'f---k---j-h-f---',
      'e---h---m---h---',
      'j-----h-f---c---',
      'c-e-f---j-------',
      'o---m-k-f---k---',
      'm---k-h-e---h---',
      'j---m---f---j---',
      'j---n---q---n---',
    ],
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: '..o...o...o...ox',
    metal: '................',
  },
  {
    // Night Stick: a swinging G minor stomp built on a bluesy guitar riff.
    bpm: [136, 148],
    swing: 0.18,
    root: 49,
    roots: [0, 0, 0, 0, 5, 5, 3, -2],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 5, 8, 12],
      [0, 5, 8, 12],
      [3, 7, 10, 15],
      [2, 5, 10, 14],
    ],
    strum: '0-0-..3-0-..5-3-',
    bass: ['0-0-..3-0-..5-3-'],
    acid: '0..0.c..0..0.7.a',
    stab: '....x.......x..x',
    hook: [
      'c...f.c.h.i.h.f.',
      'c...a.c.........',
      'c...f.c.h.i.h.f.',
      'j...h.f.c.......',
      'h...k.h.f.h.f.c.',
      'h...f.h.........',
      'j...m.j.h.f.....',
      'h...e.h.a.......',
    ],
    lead: [
      'c-..f-c-h---i-h-',
      'f-c-a---c-------',
      'c-..f-c-j---h-f-',
      'h-f-c---a-c-----',
      'h---k-h-f-h-----',
      'k---j-h-f---c---',
      'j---m-j-h-f-----',
      'h---e---a---e---',
    ],
    kick: 'x...x...x..xx...',
    snare: '....x.......x..x',
    hat: 'x.xxx.xxx.xxx.ox',
    metal: '....x.......x...',
  },
  {
    // Code Three: drum and bass in F minor. The melody glides at half the speed of the drums.
    bpm: [166, 176],
    swing: 0,
    root: 43.65,
    roots: [0, 0, -4, -4, 5, 5, -2, 7],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [0, 3, 8, 12],
      [0, 5, 8, 12],
      [0, 5, 8, 12],
      [2, 5, 10, 14],
      [2, 7, 11, 14],
    ],
    strum: '0-------..0-----',
    bass: ['0-----0---0-..c-', '0-----0-..0---7-'],
    acid: '0...c..0..7..c..',
    stab: 'x.....x.........',
    hook: [
      'c..f..j...f.c...',
      'c..f..j...h.f...',
      'c..f..k...f.c...',
      'c..f..k...j.f...',
      'c..h..k...h.c...',
      'c..h..k...j.h...',
      'a..e..h...e.a...',
      'b..e..j...n.j...',
    ],
    lead: [
      'c-------f---j---',
      'h-----f-c-------',
      'k-------j---f---',
      'c-----f-k-------',
      'h-------k---o---',
      'k-----h-c-------',
      'm-------h---e---',
      'n-------q---j---',
    ],
    kick: 'x.........x.....',
    snare: '....x..x.x..x...',
    hat: 'x.x.x.x.x.x.x.o.',
    metal: '................',
  },
  {
    // Lockdown: hypnotic techno in E flat dorian, with a three-against-four melody.
    bpm: [142, 156],
    swing: 0.04,
    root: 38.89,
    roots: [0, 0, 5, 5, 0, 0, -2, 5],
    chords: [
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [0, 5, 9, 12],
      [0, 5, 9, 12],
      [0, 3, 7, 12],
      [0, 3, 7, 12],
      [2, 5, 10, 14],
      [0, 5, 9, 12],
    ],
    strum: '..0..0..0..0..0-',
    bass: ['.00..00..00..00c'],
    acid: '0..0..c..0..7.c.',
    stab: 'x..x..x..x..x...',
    hook: [
      'c..f..j..f..l.j.',
      'c..f..j..h..f.e.',
      'c..h..l..h..o.l.',
      'c..h..l..j..h.f.',
      'c..f..j..f..l.j.',
      'c..f..j..m..j.f.',
      'a..e..h..e..m.h.',
      'c..h..l..o..l.h.',
    ],
    lead: [
      'c--f--j---l-j---',
      'h--f--e---c-----',
      'l--j--h---c-h---',
      'o--l--h---l-----',
      'o--m--j---f-j---',
      'm--j--f---e-c---',
      'm--h--e---h-m---',
      'l--h--c---h-l---',
    ],
    kick: 'x...x...x...x...',
    snare: '............x...',
    hat: 'xxo.xxo.xxo.xxox',
    metal: '...x..x....x....',
  },
  {
    // Last Rites: a galloping gothic organ chase in B flat minor.
    bpm: [150, 164],
    swing: 0,
    root: 29.14,
    roots: [0, 5, 7, 0, -4, 5, 7, 7],
    chords: [
      [0, 3, 7, 12],
      [0, 5, 8, 12],
      [2, 7, 11, 14],
      [0, 3, 7, 12],
      [0, 3, 8, 12],
      [0, 5, 8, 12],
      [2, 7, 11, 14],
      [2, 7, 11, 14],
    ],
    strum: '0-..00..0-..00..',
    bass: ['0.000.000.000.00'],
    acid: '0.c0..c00.c0..c.',
    stab: 'x...x.x.x...x.x.',
    hook: [
      'cfjfcfjfcfjfcfjf',
      'chkhchkhchkhchkh',
      'behebeheejhejnjh',
      'cfjfojfcfjfcf.c.',
      'cfkfcfkfcfkfcfkf',
      'chkhchkhokhkhfhc',
      'behebehejejejnjn',
      'behjnjhebehjnqnj',
    ],
    lead: [
      'c-f-j-f-o-m-k-j-',
      'k-h-c-h-k-j-h-f-',
      'j-h-f-e-b---e---',
      'f---e---c-------',
      'o---k---f-h-f-c-',
      'k---h---c-f-h-k-',
      'n---j---e-h-j-n-',
      'q---n---j---b---',
    ],
    kick: 'x...x...x...x...',
    snare: '....x.......x.x.',
    hat: 'x.xxx.xxx.xxx.xx',
    metal: '................',
  },
];

// FM voices. `ratio` is the modulator's pitch over the note, `index` its depth at the attack and `body` its depth
// once `decay` seconds have passed. `sustain` is the loudness kept after the attack, and 0 makes a plucked note.
const PATCHES = {
  bass: { ratio: 1, index: 4, body: 1.1, decay: 0.09, sustain: 0.6 },
  brass: { ratio: 1, index: 2.6, body: 1.5, decay: 0.16, sustain: 0.75 },
  stab: { ratio: 2, index: 2.4, body: 0.5, decay: 0.07, sustain: 0 },
  pad: { ratio: 2, index: 0.6, body: 0.9, decay: 0.8, sustain: 0.9 },
  keys: { ratio: 2, index: 1.5, body: 0.25, decay: 0.12, sustain: 0 },
};

function createMusic(audio, output, noiseBuffer) {
  const LOOKAHEAD = 0.12;
  let track = null,
    queue = [],
    lastTrack = null,
    step = 0,
    nextTime = 0,
    stepLength = 0.1,
    intensity = 0,
    section = 'drive';

  // Synths share a bus that ducks on every kick, which gives the mix its pumping feel.
  const drums = audio.createGain(),
    synths = audio.createGain(),
    subs = audio.createGain(),
    growl = audio.createGain(),
    drive = audio.createWaveShaper(),
    echo = audio.createDelay(1),
    echoReturn = audio.createGain(),
    echoTone = audio.createBiquadFilter();
  drums.gain.value = 0.85;
  drums.connect(output);
  synths.connect(output);
  // Bass has two parts: a clean sub for headphones and big speakers, and a distorted growl whose overtones
  // keep the bass line audible on phones and laptops.
  drive.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.22 * Math.tanh((i / 512 - 1) * 3));
  growl.connect(drive);
  drive.connect(subs);
  subs.connect(output);
  echoTone.type = 'lowpass';
  echoTone.frequency.value = 2600;
  echoReturn.gain.value = 0.36;
  echo.connect(echoTone);
  echoTone.connect(echoReturn);
  echoReturn.connect(echo);
  echoReturn.connect(synths);

  function panned(pan) {
    const node = audio.createStereoPanner();
    node.pan.value = pan;
    node.connect(synths);
    return node;
  }
  const center = panned(0),
    left = panned(-0.45),
    right = panned(0.45);

  // Electric guitar: a plucked string is simulated once (Karplus-Strong) and played back at other speeds for other
  // notes. Distortion comes after the strings are mixed, as in a real amp, so power chords growl together.
  function pluckString(frequency) {
    const period = Math.round(audio.sampleRate / frequency),
      buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate),
      data = buffer.getChannelData(0);
    let pick = 0;
    for (let i = 0; i < data.length; i++) {
      // Mostly a fixed shape, so the low end is equally heavy on every load. The noise is the pick's scrape.
      if (i <= period) {
        pick += (Math.random() * 2 - 1 - pick) * 0.6;
        data[i] = 0.35 * (1 - (2 * i) / period) + 0.65 * pick;
      } else data[i] = 0.4985 * (data[i - period] + data[i - period - 1]);
    }
    return { buffer, frequency: audio.sampleRate / (period + 0.5) };
  }
  function eq(type, frequency, gain = 0) {
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.gain.value = gain;
    return filter;
  }
  function distort(amount, oversample) {
    const shaper = audio.createWaveShaper();
    shaper.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * amount));
    shaper.oversample = oversample;
    return shaper;
  }
  // A warm, dark amp and speaker. The guitars sit behind the synths and duck with them on every kick.
  function guitarist(pan) {
    const input = audio.createGain(),
      side = audio.createStereoPanner(),
      volume = audio.createGain();
    side.pan.value = pan;
    volume.gain.value = 0.2;
    [
      input,
      eq('highpass', 120),
      distort(4, '2x'),
      eq('lowshelf', 300, 2),
      eq('peaking', 3000, -6),
      eq('lowpass', 2200),
      eq('lowpass', 2800),
      volume,
      side,
      synths,
    ].reduce((from, to) => from.connect(to));
    return { input, string: pluckString(65) };
  }
  const guitarists = [guitarist(-0.85), guitarist(0.85)];

  // The kick is overdriven until its tail rumbles. The acid line gets a lighter squeeze.
  const kickAmp = audio.createGain(),
    acidAmp = audio.createGain(),
    kickVolume = audio.createGain(),
    acidVolume = audio.createGain();
  kickVolume.gain.value = 0.85;
  acidVolume.gain.value = 0.32;
  [kickAmp, distort(3.5, '2x'), eq('lowpass', 5000), kickVolume, drums].reduce((from, to) => from.connect(to));
  [acidAmp, distort(2.5, 'none'), eq('highpass', 180), acidVolume, synths].reduce((from, to) => from.connect(to));
  acidVolume.connect(echo);

  function level(volume, time, length, out = drums) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(out);
    return gain;
  }
  function pitched(semitones, octave) {
    return track.root * octave * Math.pow(2, semitones / 12);
  }
  function fm(name, frequency, time, length, volume, out, wet = false) {
    const patch = PATCHES[name],
      end = time + length + 0.05,
      carrier = audio.createOscillator(),
      modulator = audio.createOscillator(),
      depth = audio.createGain(),
      gain = audio.createGain(),
      bright = (0.75 + intensity * 0.6) * frequency * patch.ratio;
    carrier.frequency.value = frequency;
    modulator.frequency.value = frequency * patch.ratio;
    depth.gain.setValueAtTime(patch.index * bright, time);
    depth.gain.setTargetAtTime(patch.body * bright, time, patch.decay);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    if (patch.sustain) {
      gain.gain.setTargetAtTime(volume * patch.sustain, time + 0.004, patch.decay);
      gain.gain.setTargetAtTime(0, time + length - 0.01, 0.012);
    } else gain.gain.setTargetAtTime(0, time + 0.004, length / 4);
    modulator.connect(depth);
    depth.connect(carrier.frequency);
    carrier.connect(gain);
    gain.connect(out);
    if (wet) gain.connect(echo);
    // Long notes gain vibrato, like a held brass note.
    if (name === 'brass' && length > 0.25) {
      const vibrato = audio.createOscillator(),
        amount = audio.createGain();
      vibrato.frequency.value = 6;
      amount.gain.setValueAtTime(0, time + 0.12);
      amount.gain.linearRampToValueAtTime(14, time + 0.3);
      vibrato.connect(amount);
      amount.connect(carrier.detune);
      amount.connect(modulator.detune);
      vibrato.start(time);
      vibrato.stop(end);
    }
    carrier.start(time);
    modulator.start(time);
    carrier.stop(end);
    modulator.stop(end);
  }
  function hit(type, cutoff, time, length, volume) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    source.buffer = noiseBuffer;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = cutoff;
    source.connect(filter);
    filter.connect(level(volume, time, length));
    source.start(time, Math.random() * 0.5);
    source.stop(time + length);
  }
  function drop(wave, from, to, fall, time, length, volume, out) {
    const osc = audio.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + fall);
    osc.connect(level(volume, time, length, out));
    osc.start(time);
    osc.stop(time + length);
  }
  function kick(time) {
    drop('sine', 280, 48, 0.08, time, 0.34, 1, kickAmp);
    hit('highpass', 3000, time, 0.012, 0.25);
    synths.gain.setValueAtTime(0.4, time);
    synths.gain.linearRampToValueAtTime(1, time + stepLength * 1.8);
    // The bass gets right out of the way, so kick and sub hit one after the other instead of blurring.
    subs.gain.setValueAtTime(0.15, time);
    subs.gain.linearRampToValueAtTime(1, time + stepLength * 1.6);
  }
  function snare(time, volume) {
    drop('triangle', 260, 170, 0.05, time, 0.12, 0.5 * volume);
    hit('bandpass', 1900, time, 0.2, 1.3 * volume);
    hit('highpass', 5000, time, 0.13, 0.5 * volume);
  }
  function playBass(semitones, time, length) {
    const frequency = pitched(semitones, 2),
      end = time + length + 0.05,
      gain = audio.createGain(),
      filter = audio.createBiquadFilter(),
      open = 500 + intensity * 2200;
    fm('bass', frequency, time, length, 0.3, growl);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.2, time + 0.005);
    gain.gain.setTargetAtTime(0, time + length - 0.01, 0.012);
    filter.type = 'lowpass';
    filter.Q.value = 7;
    filter.frequency.setValueAtTime(open, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + Math.max(0.12, length));
    filter.connect(gain);
    gain.connect(growl);
    for (const detune of [-14, 14]) {
      const saw = audio.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = frequency;
      saw.detune.value = detune;
      saw.connect(filter);
      saw.start(time);
      saw.stop(end);
    }
    // Keep the sub between 36 and 72 Hz: lower is not heard, higher is not felt.
    let low = frequency;
    while (low > 72) low /= 2;
    while (low < 36) low *= 2;
    const sub = audio.createOscillator(),
      subGain = audio.createGain();
    sub.frequency.value = low;
    subGain.gain.setValueAtTime(0, time);
    subGain.gain.linearRampToValueAtTime(0.4, time + 0.008);
    subGain.gain.setTargetAtTime(0, time + length - 0.01, 0.015);
    sub.connect(subGain);
    subGain.connect(subs);
    sub.start(time);
    sub.stop(end + 0.03);
  }
  // Both guitarists play the same part on their own strings and a hair apart, for the wide double-tracked sound.
  function playGuitars(semitones, time, length) {
    guitarists.forEach(({ input, string }, k) => {
      const start = time + k * 0.007,
        filter = eq('lowpass', 3000),
        gain = audio.createGain();
      gain.gain.setValueAtTime(0.5, start);
      gain.gain.setTargetAtTime(0, start + length - 0.015, 0.006);
      filter.connect(gain);
      gain.connect(input);
      // Root, pure fifth and octave. A pure fifth stays tight under this much distortion.
      for (const ratio of [1, 1.5, 2]) {
        const source = audio.createBufferSource();
        source.buffer = string.buffer;
        source.playbackRate.value = (pitched(semitones, 2) * ratio * (k ? 1.002 : 0.999)) / string.frequency;
        source.connect(filter);
        source.start(start);
        source.stop(start + length + 0.05);
      }
    });
  }
  // A squelching 303-style line. Its filter opens over the 8 bars, and danger opens it further.
  function playAcid(frequency, time, accent, bar) {
    const osc = audio.createOscillator(),
      filter = eq('lowpass', 300),
      gain = audio.createGain(),
      open = (500 + bar * 170 + intensity * 1500) * (accent ? 1.6 : 1);
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;
    filter.Q.value = 13;
    filter.frequency.setValueAtTime(open, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + stepLength * 1.1);
    gain.gain.setValueAtTime(accent ? 0.5 : 0.35, time);
    gain.gain.setTargetAtTime(0, time + stepLength * 0.8, 0.012);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(acidAmp);
    osc.start(time);
    osc.stop(time + stepLength * 1.5);
  }
  // Steps the note at i lasts, counting the holds after it.
  function held(pattern, i) {
    let length = 1;
    while (pattern[i + length] === '-') length++;
    return length;
  }
  function noteAt(pattern, i) {
    return /[0-9a-z]/.test(pattern[i]) ? parseInt(pattern[i], 36) : null;
  }

  function playDrums(time, i, bar) {
    if (section === 'build') {
      // The beat drops out, a riser and a snare roll wind up, then a beat of silence before the drop.
      const progress = (bar * 16 + i) / 128;
      if (bar === 7 && i >= 12) return;
      hit('bandpass', 400 + 7000 * progress * progress, time, stepLength * 1.3, 0.04 + 0.3 * progress);
      if (bar >= 4 && bar < 7 && i % 4 === 0) kick(time);
      if (bar >= 2 && i % (bar < 4 ? 4 : bar < 6 ? 2 : 1) === 0) snare(time, 0.15 + progress * 0.6);
      return;
    }
    const fill = bar === 7 && i >= 12;
    if (i === 0 && bar % 4 === 0) hit('highpass', 4500, time, 1.3, bar ? 0.2 : 0.4);
    if (track.kick[i] === 'x' && !fill) kick(time);
    if (fill) {
      snare(time, 0.4 + (i - 12) * 0.15);
      drop('sine', 330 - (i - 12) * 55, 90, 0.16, time, 0.2, 0.5);
    } else if (track.snare[i] === 'x') snare(time, i % 8 === 4 ? 0.9 : 0.3);
    if (track.hat[i] === 'o') hit('highpass', 7000, time, 0.12, 0.5);
    else if (track.hat[i] === 'x' || intensity > 0.5) hit('highpass', 8500, time, 0.035, i % 4 ? 0.22 : 0.3);
    // A ride cymbal pushes the drop along.
    if (section === 'drop' && i % 2 === 0) hit('bandpass', 6200, time, 0.09, 0.28);
    if (track.metal[i] === 'x') {
      drop('square', 311, 308, 0.09, time, 0.09, 0.05);
      drop('square', 467, 462, 0.06, time, 0.06, 0.04);
    }
  }
  function playSynths(time, i, bar) {
    const building = section === 'build';
    if (building && bar === 7 && i >= 12) return;
    const chord = track.chords[bar % track.chords.length],
      // The drive stays on the song's root, and the other sections follow the chords.
      root = section === 'drive' ? 0 : track.roots[bar],
      bassLine = track.bass[bar % track.bass.length],
      bass = noteAt(bassLine, i),
      acid = noteAt(track.acid, i);
    if (bass !== null && !building) playBass(root + bass, time, stepLength * 0.95 * held(bassLine, i));
    if (acid !== null && (section !== 'drop' || intensity > 0.45))
      playAcid(pitched(root + acid, 4), time, i % 8 === 3 || i % 8 === 6, bar);

    // The hook carries the build and answers the acid line in the second half of the drive.
    const hook = noteAt(track.hook[section === 'drive' ? 0 : bar % track.hook.length], i);
    if (hook !== null && (building || (section === 'drive' && bar >= 4))) {
      fm('keys', pitched(hook, 8), time, 0.45, building ? 0.24 : 0.17, left, true);
      fm('keys', pitched(hook, 16), time, 0.3, building ? 0.12 : 0.08, right);
    }
    if (section === 'drive') return;
    if (i === 0)
      for (const n of chord) fm('pad', pitched(n, 8), time, stepLength * 15.5, building ? 0.07 : 0.045, center);
    if (building) return;

    // Roots below the lowest string move up an octave.
    if (noteAt(track.strum, i) !== null)
      playGuitars(root < 0 ? root + 12 : root, time, stepLength * held(track.strum, i) * 0.95);
    if (track.stab[i] === 'x')
      chord.forEach((n, k) => fm('stab', pitched(n, 8), time, 0.3, 0.14, k % 2 ? left : right));
    const line = track.lead[bar],
      lead = noteAt(line, i);
    if (lead !== null) {
      const length = stepLength * held(line, i) * 0.92;
      fm('brass', pitched(lead, 8), time, length, 0.27, left, true);
      fm('brass', pitched(lead, 8) * 1.006, time, length, 0.27, right);
      if (intensity > 0.6) fm('brass', pitched(lead, 16), time, length, 0.05, center);
    }
  }
  function nextTrack() {
    if (!queue.length) {
      queue = [...TRACKS];
      for (let i = queue.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[k]] = [queue[k], queue[i]];
      }
      // Songs are taken from the end. A new shuffle must not open with the song that just played.
      if (queue.at(-1) === lastTrack) queue.reverse();
    }
    track = lastTrack = queue.pop();
    step = 0;
  }
  function playStep(time) {
    if (step === SECTIONS.length * 128) nextTrack();
    const i = step % 16,
      bar = Math.floor(step / 16) % 8;
    // Speed and section change only on a bar line, so the beat stays solid.
    if (i === 0) {
      stepLength = 15 / (track.bpm[0] + (track.bpm[1] - track.bpm[0]) * intensity);
      echo.delayTime.setTargetAtTime(stepLength * 3, time, 0.05);
      // Danger skips the build and goes straight to another drop.
      section = SECTIONS[Math.floor(step / 128)];
      if (section === 'build' && intensity > 0.55) section = 'drop';
    }
    const swung = time + (i % 2 ? track.swing * stepLength : 0);
    playDrums(swung, i, bar);
    playSynths(swung, i, bar);
  }
  return {
    get intensity() {
      return intensity;
    },
    start() {
      nextTrack();
      intensity = 0.2;
      nextTime = audio.currentTime + 0.1;
    },
    stop() {
      track = null;
    },
    // Call every frame. Notes are scheduled slightly ahead, so a slow frame never breaks the rhythm.
    update(target, dt) {
      if (!track) return;
      // Danger is felt at once but fades slowly.
      intensity += (target - intensity) * Math.min(1, dt * (target > intensity ? 2.5 : 0.7));
      if (nextTime < audio.currentTime) nextTime = audio.currentTime + 0.03;
      while (nextTime < audio.currentTime + LOOKAHEAD) {
        playStep(nextTime);
        nextTime += stepLength;
        step++;
      }
    },
  };
}
