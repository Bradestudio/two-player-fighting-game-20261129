// Sound, synthesised live with WebAudio — no sound files. Every effect is a short
// oscillator or filtered-noise burst built when it is needed, so the game ships no
// audio assets and never touches the network. The context is created on the first
// user gesture; until then every call is a silent no-op.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || context.state === 'suspended') {
      if (context) context.resume().catch(() => {});
      if (!context || context.state === 'suspended') return;
    }
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    if (!ensure() || context.state === 'suspended') return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    /** Call on any pointer or key gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    swing() {
      noise(0.09, 0.5, 2400);
    },
    hit() {
      tone(180, 0.12, 'square', 0.9, 70);
      noise(0.1, 0.7, 1200);
    },
    heavyHit() {
      tone(120, 0.2, 'square', 1, 45);
      noise(0.18, 0.9, 900);
    },
    block() {
      tone(520, 0.07, 'triangle', 0.6, 380);
    },
    jump() {
      tone(280, 0.14, 'sine', 0.5, 560);
    },
    special() {
      tone(660, 0.3, 'sawtooth', 0.55, 140);
      noise(0.25, 0.5, 3200);
    },
    ko() {
      tone(90, 0.7, 'sawtooth', 1, 30);
      noise(0.5, 1, 600);
    },
    round() {
      tone(440, 0.12, 'triangle', 0.7);
      tone(660, 0.18, 'triangle', 0.7);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.22, 'triangle', 0.7), i * 110);
      });
    },
  };
}
