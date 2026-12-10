// Tiny synthesized SFX kit (Web Audio, no files).
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(f: number, at: number, dur: number, type: OscillatorType = "sine", vol = 0.2, slide?: number) {
  const c = ac(); const t = c.currentTime + at;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out!); o.start(t); o.stop(t + dur + 0.05);
}
function noise(at: number, dur: number, vol = 0.2, freq = 1000, type: BiquadFilterType = "bandpass") {
  const c = ac(); const t = c.currentTime + at;
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out!); s.start(t);
}
const safe = (fn: () => void) => { try { fn(); } catch { /* audio unavailable */ } };
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no haptics */ } };

export const sfx = {
  gift: () => safe(() => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.18, "triangle", 0.16)); buzz(20); }),
  ping: (big: boolean) => safe(() => { if (big) { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.25, "triangle", 0.1)); noise(0, 0.4, 0.04, 7000, "highpass"); } else { tone(1319, 0, 0.09, "sine", 0.07); tone(1760, 0.07, 0.14, "sine", 0.06); } }),
  click: () => safe(() => tone(880, 0, 0.05, "square", 0.06)),
  lever: () => safe(() => { tone(420, 0, 0.22, "sawtooth", 0.16, 70); noise(0, 0.18, 0.2, 600); tone(110, 0.22, 0.2, "sine", 0.4, 40); noise(0.22, 0.08, 0.3, 200, "lowpass"); tone(300, 0.3, 0.5, "sawtooth", 0.05, 1400); buzz(30); }),
  tick: (n: number) => safe(() => tone(900 + (n % 6) * 120, 0, 0.03, "square", 0.035)),
  stop: (i: number) => safe(() => { tone(180 + i * 70, 0, 0.16, "triangle", 0.35, 80); noise(0, 0.07, 0.35, 300, "lowpass"); tone(1200 + i * 300, 0, 0.08, "sine", 0.12); buzz(25); }),
  win: (rarity: string) => safe(() => {
    if (rarity === "COMMON") { tone(523, 0, 0.14, "triangle", 0.2); tone(659, 0.12, 0.25, "triangle", 0.2); return; }
    if (rarity === "RARE") {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.22));
      [1047, 1319, 1568].forEach((f) => tone(f, 0.5, 0.8, "sine", 0.1));
      noise(0.45, 0.5, 0.08, 6000, "highpass"); buzz([40, 40, 80]); return;
    }
    tone(60, 0, 0.9, "sine", 0.6, 30); noise(0, 0.5, 0.3, 150, "lowpass");
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => { tone(f, i * 0.08, 0.35, "square", 0.1); tone(f / 2, i * 0.08, 0.35, "sawtooth", 0.07); });
    [523, 659, 784, 1047].forEach((f) => { tone(f, 0.62, 1.6, "sawtooth", 0.07); tone(f * 2, 0.62, 1.6, "triangle", 0.08); });
    for (let i = 0; i < 28; i++) tone(1800 + Math.random() * 2600, 0.7 + i * 0.07 + Math.random() * 0.04, 0.12, "sine", 0.09);
    noise(0.6, 1.4, 0.07, 7000, "highpass"); buzz([60, 40, 60, 40, 200]);
  }),
};
