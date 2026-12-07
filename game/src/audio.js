// Tiny WebAudio bleeps, no assets: a scan chime, a fuel pickup pluck, a low thud for
// an asteroid strike and a little arpeggio for a completed survey. Silent until the
// player first interacts, as browsers require.
export function createAudio() {
  let context = null;
  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = AudioContext ? new AudioContext() : null;
    } catch { context = null; }
    return context;
  }
  function tone(freq, at, dur, type = 'sine', gain = 0.08) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur);
  }
  return {
    unlock() { ensure(); },
    scan() { tone(523, 0, 0.12, 'triangle'); tone(659, 0.09, 0.12, 'triangle'); tone(784, 0.18, 0.22, 'triangle'); },
    pickup() { tone(660, 0, 0.1, 'triangle'); tone(880, 0.07, 0.12, 'triangle'); },
    hit() { tone(140, 0, 0.2, 'square', 0.06); tone(90, 0.05, 0.25, 'square', 0.05); },
    win() { tone(523, 0, 0.15, 'triangle'); tone(659, 0.12, 0.15, 'triangle'); tone(784, 0.24, 0.15, 'triangle'); tone(1047, 0.36, 0.3, 'triangle'); },
  };
}
