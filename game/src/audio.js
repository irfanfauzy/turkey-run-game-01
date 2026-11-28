// All sounds are synthesized in the browser with WebAudio: no audio
// files, no network. A gobble is a burst of descending square blips,
// a pickup is a bright two-note cluck, the alarm is a rising sting.
let context = null;

export function unlockAudio() {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

function tone(freq, start, duration, type = 'square', gain = 0.05) {
  if (!context) return;
  try {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, context.currentTime + start);
    amp.gain.setValueAtTime(gain, context.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
    osc.connect(amp);
    amp.connect(context.destination);
    osc.start(context.currentTime + start);
    osc.stop(context.currentTime + start + duration + 0.02);
  } catch {
    // Audio is decoration: a failure never breaks the game.
  }
}

export function gobbleSound() {
  tone(620, 0, 0.09, 'square', 0.06);
  tone(520, 0.09, 0.09, 'square', 0.06);
  tone(430, 0.18, 0.1, 'square', 0.06);
  tone(340, 0.28, 0.16, 'square', 0.07);
}

export function pickupSound() {
  tone(880, 0, 0.08, 'sine', 0.07);
  tone(1320, 0.07, 0.12, 'sine', 0.07);
}

export function alarmSound() {
  tone(392, 0, 0.12, 'sawtooth', 0.05);
  tone(523, 0.12, 0.16, 'sawtooth', 0.05);
}

export function hurtSound() {
  tone(220, 0, 0.2, 'sawtooth', 0.08);
  tone(160, 0.15, 0.25, 'sawtooth', 0.08);
}

export function dashSound() {
  tone(300, 0, 0.06, 'sine', 0.04);
  tone(520, 0.05, 0.08, 'sine', 0.04);
}

export function stageSound() {
  tone(523, 0, 0.1, 'sine', 0.06);
  tone(659, 0.1, 0.1, 'sine', 0.06);
  tone(784, 0.2, 0.18, 'sine', 0.07);
}

export function winSound() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.12, 0.22, 'triangle', 0.07));
}

export function caughtSound() {
  [330, 262, 196, 131].forEach((freq, i) => tone(freq, i * 0.14, 0.22, 'sawtooth', 0.06));
}
