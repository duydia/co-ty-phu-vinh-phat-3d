// Retro Web Audio synthesizer for 3D board interactions

let soundEnabled = true;
let audioCtx = null;

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  return soundEnabled;
}

export function unlockAudio() {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  } catch (_) {}
}

if (typeof window !== 'undefined') {
  const onceUnlock = () => {
    unlockAudio();
    window.removeEventListener('touchstart', onceUnlock);
    window.removeEventListener('pointerdown', onceUnlock);
  };
  window.addEventListener('touchstart', onceUnlock, { passive: true });
  window.addEventListener('pointerdown', onceUnlock, { passive: true });
}

function playTone(freq, dur = 0.08, type = 'triangle', vol = 0.08, delay = 0) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + delay);
    osc.stop(audioCtx.currentTime + delay + dur);
  } catch (_) {}
}

export function sfxDiceBounce(step = 0) {
  playTone(220 + step * 55, 0.045, 'square', 0.045, 0);
}

export function sfxStep() {
  playTone(480, 0.04, 'sine', 0.055);
}

export function sfxCash() {
  playTone(880, 0.07, 'triangle', 0.075, 0);
  playTone(1318, 0.13, 'triangle', 0.075, 0.07);
}

export function sfxBuild() {
  playTone(392, 0.06, 'triangle', 0.08, 0);
  playTone(523, 0.07, 'triangle', 0.08, 0.06);
  playTone(659, 0.12, 'triangle', 0.08, 0.12);
}

export function sfxPay() {
  playTone(330, 0.09, 'sawtooth', 0.045, 0);
  playTone(247, 0.14, 'sawtooth', 0.045, 0.08);
}

export function sfxJail() {
  playTone(440, 0.12, 'sawtooth', 0.055, 0);
  playTone(311, 0.24, 'sawtooth', 0.055, 0.12);
}

export function sfxCard() {
  playTone(587, 0.06, 'triangle', 0.07, 0);
  playTone(784, 0.1, 'triangle', 0.07, 0.06);
}
