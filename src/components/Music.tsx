"use client";
import { useEffect, useRef, useState } from "react";

// Procedural afro-house Christmas loop (public-domain carol motifs), Web Audio only.
const N: Record<string, number> = {};
["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].forEach((n, i) => {
  for (let o = 1; o <= 6; o++) N[n + o] = 440 * Math.pow(2, (i - 9 + (o - 4) * 12) / 12);
});
const BPM = 122;
const VOL = 0.5;
// 8-bar lead, [bar, step(16th), note, length in steps]
const LEAD: [number, number, string, number][] = [
  [0,0,"E5",2],[0,2,"E5",2],[0,4,"E5",4],[0,8,"E5",2],[0,10,"E5",2],[0,12,"E5",4],
  [1,0,"E5",2],[1,2,"G5",2],[1,4,"C5",3],[1,7,"D5",1],[1,8,"E5",6],
  [2,0,"F5",2],[2,2,"F5",2],[2,4,"F5",3],[2,7,"F5",1],[2,8,"F5",2],[2,10,"E5",2],[2,12,"E5",2],[2,14,"E5",1],[2,15,"E5",1],
  [3,0,"E5",2],[3,2,"D5",2],[3,4,"D5",2],[3,6,"E5",2],[3,8,"D5",4],[3,12,"G5",4],
  [4,0,"G5",3],[4,3,"F5",1],[4,4,"E5",2],[4,6,"D5",2],[4,8,"C5",2],[4,10,"D5",2],[4,12,"E5",2],[4,14,"C5",2],
  [5,0,"D5",2],[5,2,"E5",2],[5,4,"F5",2],[5,6,"D5",2],[5,8,"E5",3],[5,11,"D5",1],[5,12,"C5",2],[5,14,"B4",2],
  [6,0,"C5",3],[6,3,"E5",3],[6,6,"G5",2],[6,8,"C6",6],
];
const CHORDS = [["A3","C4","E4","G4"],["F3","A3","C4","E4"],["C4","E4","G4","B4"],["G3","B3","D4","F4"]];
const ROOTS = ["A1", "F1", "C2", "G1"];
const BASS_STEPS = [0, 3, 6, 10, 11, 14];
const STAB_STEPS = [0, 3, 6, 11, 14];
const CONGA: Record<number, number> = { 2: 320, 5: 260, 7: 320, 10: 220, 13: 320, 15: 260 };
const RIM = [3, 6, 10, 12];

export default function Music() {
  const ctxRef = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const [on, setOn] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    ctxRef.current = ctx;
    const out = ctx.createGain(); out.gain.value = VOL; master.current = out;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    out.connect(comp).connect(ctx.destination);
    const pump = ctx.createGain(); pump.connect(out); // sidechained bus
    const stabLp = ctx.createBiquadFilter(); stabLp.type = "lowpass"; stabLp.frequency.value = 1800; stabLp.Q.value = 4; stabLp.connect(pump);

    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = (t: number, dur: number, vol: number, freq: number, type: BiquadFilterType = "highpass") => {
      const s = ctx.createBufferSource(); s.buffer = nb; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur + 0.02);
    };
    const osc = (f: number, t: number, dur: number, vol: number, type: OscillatorType, dest: AudioNode, slideFrom?: number) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type;
      if (slideFrom) { o.frequency.setValueAtTime(slideFrom, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); } else o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    };
    const kick = (t: number) => {
      osc(45, t, 0.32, 0.95, "sine", out, 160); noise(t, 0.02, 0.25, 3000);
      pump.gain.cancelScheduledValues(t); pump.gain.setValueAtTime(0.35, t); pump.gain.linearRampToValueAtTime(1, t + 0.22);
    };
    const pluck = (f: number, t: number, dur: number) => { osc(f, t, Math.max(0.18, dur), 0.16, "sine", pump); osc(f * 4, t, 0.06, 0.05, "sine", pump); osc(f * 2, t, 0.12, 0.05, "triangle", pump); };

    const sp = 60 / BPM / 4;
    let next = ctx.currentTime + 0.1, step = 0;
    const timer = window.setInterval(() => {
      while (next < ctx.currentTime + 0.35) {
        const s = step % 16, bar = Math.floor(step / 16), b8 = bar % 8, sec = Math.floor(bar / 8) % 4;
        const t = next + (s % 2 ? sp * 0.12 : 0); // light swing
        const full = sec !== 0 || bar >= 4 ? true : b8 >= 4; // short intro on very first pass
        const breakBar = b8 === 7;
        if (s % 4 === 0 && !(breakBar && s >= 8)) kick(t);
        if (s % 4 === 2) noise(t, 0.12, 0.16, 8000); // open hat offbeat
        noise(t, 0.03, s % 2 ? 0.07 : 0.035, 10000); // shaker
        if (CONGA[s]) osc(CONGA[s], t, 0.14, 0.2, "sine", out, CONGA[s] * 1.5);
        if (RIM.includes(s)) { osc(1700, t, 0.03, 0.09, "square", out); }
        if ((s === 4 || s === 12) && full) { noise(t, 0.14, 0.22, 1500, "bandpass"); noise(t + 0.012, 0.1, 0.15, 2200, "bandpass"); }
        if (breakBar && s >= 8) noise(t, 0.05, 0.08 + (s - 8) * 0.03, 2500, "bandpass"); // snare roll fill
        if (breakBar && s === 0) { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(2400, t + sp * 16); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + sp * 15); g.gain.linearRampToValueAtTime(0.0001, t + sp * 16); o.connect(g).connect(out); o.start(t); o.stop(t + sp * 16 + 0.05); }
        if (b8 === 0 && s === 0 && bar > 0) noise(t, 1.2, 0.18, 6000); // crash
        const ci = bar % 4;
        if (BASS_STEPS.includes(s) && full) osc(N[ROOTS[ci]] * (s === 11 ? 2 : 1), t, 0.28, 0.5, "sine", pump, N[ROOTS[ci]] * 2.2); // log-drum bass
        if (STAB_STEPS.includes(s)) CHORDS[ci].forEach((n) => osc(N[n], t, 0.16, 0.05, "sawtooth", stabLp));
        if (sec !== 3 || b8 >= 4) LEAD.forEach(([lb, ls, n, len]) => { if (lb === b8 && ls === s) pluck(N[n], t, len * sp * 0.9); });
        step++; next += sp;
      }
    }, 80);

    const start = () => ctx.resume().then(() => setOn(ctx.state === "running"));
    start();
    const evs = ["pointerdown", "keydown", "touchstart", "scroll", "wheel"];
    const unlock = () => { start(); if (ctx.state === "running") evs.forEach((e) => window.removeEventListener(e, unlock)); };
    evs.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => { clearInterval(timer); evs.forEach((e) => window.removeEventListener(e, unlock)); ctx.close(); };
  }, []);

  const toggle = () => {
    const m = !muted; setMuted(m);
    if (master.current) master.current.gain.value = m ? 0 : VOL;
    ctxRef.current?.resume().then(() => setOn(true));
  };
  return (
    <button onClick={toggle} className="glass rounded-full px-3 py-1.5 text-xs font-semibold" aria-label="Toggle music">
      {!on ? "🔇 Tap anywhere for music" : muted ? "🔇 Music off" : "🪘 Afro house carols"}
    </button>
  );
}
