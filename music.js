// Generated soundtrack: one track per floor. Layers and tempo follow an intensity value from 0 to 1.
// Patterns have 16 steps. '.' is a rest, 'x' is a drum hit, and 0-f is a pitch in semitones above the root.
const TRACKS = [
  {
    // The Holding Cells: tense, ticking, minor.
    bpm: [104, 152],
    root: 41.2,
    bars: [0, 0, 1, -2],
    bass: '0.0.0.0.0.0.1.3.',
    bassWave: 'sawtooth',
    lead: '0.7.c.7.d.c.7.1.',
    leadWave: 'square',
    leadLength: 0.12,
    kick: 'x.....x.x.......',
    snare: '....x.......x..x',
    hat: 'x.x.x.x.x.x.x.xx',
    metal: '................',
  },
  {
    // The Drainage: lurching rhythm with hollow, dripping bells.
    bpm: [92, 140],
    root: 36.7,
    bars: [0, 0, -1, 1],
    bass: '0..0..0...0..1..',
    bassWave: 'triangle',
    lead: 'c..6..d...7..1..',
    leadWave: 'sine',
    leadLength: 0.45,
    kick: 'x..x..x...x..x..',
    snare: '....x.......x...',
    hat: '..x..x..x..x..x.',
    metal: '..........x.....',
  },
  {
    // The Boiler Room: relentless machinery.
    bpm: [122, 168],
    root: 32.7,
    bars: [0, 0, 6, 1],
    bass: '0000001100006655',
    bassWave: 'sawtooth',
    lead: '0.c.6.c.1.c.7.6.',
    leadWave: 'sawtooth',
    leadLength: 0.1,
    kick: 'x...x...x...x.x.',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
    metal: 'x..x..x...x..x..',
  },
];

function createMusic(audio, output, noiseBuffer) {
  const LOOKAHEAD = 0.12;
  let track = null,
    step = 0,
    nextTime = 0,
    intensity = 0;

  function level(volume, time, length) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(output);
    return gain;
  }
  function note(wave, frequency, time, length, volume, cutoff) {
    const osc = audio.createOscillator(),
      filter = audio.createBiquadFilter();
    osc.type = wave;
    osc.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.3), time + length);
    osc.connect(filter);
    filter.connect(level(volume, time, length));
    osc.start(time);
    osc.stop(time + length);
  }
  function hit(type, cutoff, time, length, volume) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    source.buffer = noiseBuffer;
    filter.type = type;
    filter.frequency.value = cutoff;
    source.connect(filter);
    filter.connect(level(volume, time, length));
    source.start(time, Math.random() * 0.5);
    source.stop(time + length);
  }
  function kick(time) {
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    osc.connect(level(0.8, time, 0.2));
    osc.start(time);
    osc.stop(time + 0.2);
  }
  function playStep(time, stepLength) {
    const i = step % 16,
      bar = Math.floor(step / 16),
      root = track.root * Math.pow(2, track.bars[bar % track.bars.length] / 12),
      pitch = (pattern) => (pattern[i] === '.' ? null : root * Math.pow(2, parseInt(pattern[i], 16) / 12)),
      bass = pitch(track.bass),
      lead = pitch(track.lead);
    if (bass) note(track.bassWave, bass * 2, time, stepLength * 1.6, 0.34, 260 + intensity * 1300);
    if (track.kick[i] === 'x' && (intensity > 0.2 || i === 0)) kick(time);
    if (intensity > 0.32 && track.hat[i] === 'x') hit('highpass', 7000, time, 0.04, 0.13);
    if (intensity > 0.4 && lead)
      note(
        track.leadWave,
        lead * 8,
        time,
        track.leadLength,
        0.05 + intensity * 0.06,
        1200 + intensity * 2600,
      );
    if (intensity > 0.5 && track.snare[i] === 'x') hit('bandpass', 1800, time, 0.14, 0.5);
    if (intensity > 0.3 && track.metal[i] === 'x') {
      note('square', 311, time, 0.09, 0.07, 3000);
      note('square', 467, time, 0.06, 0.06, 4000);
    }
    // At the top end, clashing strings stab on the downbeat.
    if (intensity > 0.72 && (i === 0 || i === 10)) {
      note('sawtooth', root * 16, time, 0.3, 0.07, 3500);
      note('sawtooth', root * 16 * Math.pow(2, 1 / 12), time, 0.3, 0.07, 3500);
    }
  }
  return {
    get intensity() {
      return intensity;
    },
    start(index) {
      track = TRACKS[index];
      step = 0;
      intensity = 0;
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
        const bpm = track.bpm[0] + (track.bpm[1] - track.bpm[0]) * intensity,
          stepLength = 60 / bpm / 4;
        playStep(nextTime, stepLength);
        nextTime += stepLength;
        step++;
      }
    },
  };
}
