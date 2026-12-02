// Synthesised sound effects: tiny WebAudio blips, no audio files at all.
// Everything is built from oscillators, so the game stays zero-network.
let audioContext = null;

function context() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(freq, duration, type = 'sine', volume = 0.12, slideTo = null) {
  const ctx = context();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noiseBurst(duration = 0.25, volume = 0.08) {
  const ctx = context();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

/** Play a named effect; does nothing when muted. */
export function playSound(state, name) {
  if (state.muted) return;
  switch (name) {
    case 'plant':
      tone(320, 0.12, 'triangle', 0.12, 180);
      break;
    case 'water':
      noiseBurst(0.3, 0.09);
      tone(520, 0.18, 'sine', 0.05, 700);
      break;
    case 'harvest':
      tone(660, 0.1, 'sine', 0.12);
      setTimeout(() => tone(880, 0.14, 'sine', 0.12), 90);
      break;
    case 'coin':
      tone(990, 0.09, 'square', 0.06);
      setTimeout(() => tone(1320, 0.16, 'square', 0.06), 80);
      break;
    case 'buy':
      tone(440, 0.08, 'triangle', 0.1, 560);
      break;
    case 'day':
      tone(523, 0.12, 'sine', 0.1);
      setTimeout(() => tone(659, 0.12, 'sine', 0.1), 110);
      setTimeout(() => tone(784, 0.2, 'sine', 0.1), 220);
      break;
    case 'rain':
      noiseBurst(0.5, 0.06);
      break;
    case 'error':
      tone(160, 0.15, 'sawtooth', 0.07, 120);
      break;
    case 'click':
      tone(700, 0.05, 'sine', 0.06);
      break;
    default:
      break;
  }
}
