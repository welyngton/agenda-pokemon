// Efeitos sonoros 8-bit gerados com Web Audio (onda quadrada), sem arquivos de áudio.
let ctx = null;
let on = true;

export const setSound = (v) => (on = !!v);
export const isSoundOn = () => on;

function tone(freq, start, dur, type = 'square', vol = 0.06) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(vol, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.02);
}

const SEQ = {
  select: [[1320, 0, 0.05]],
  open: [[880, 0, 0.05], [1320, 0.05, 0.06]],
  save: [[660, 0, 0.07], [990, 0.07, 0.1]],
  error: [[220, 0, 0.12], [165, 0.12, 0.18]],
  release: [[784, 0, 0.08], [659, 0.08, 0.08], [523, 0.16, 0.16]],
  shake: [[300, 0, 0.06], [300, 0.4, 0.06], [300, 0.8, 0.06]],
  // pequena fanfarra original
  catch: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.28], [784, 0.6, 0.1], [1047, 0.7, 0.35]],
};

export function sfx(name) {
  if (!on) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [f, s, d] of SEQ[name] || []) tone(f, s, d);
  } catch {
    /* áudio indisponível */
  }
}
