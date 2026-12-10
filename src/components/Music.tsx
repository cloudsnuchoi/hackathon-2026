"use client";
import { useEffect, useRef, useState } from "react";

// Procedural lo-fi Christmas loop (public-domain melodies), Web Audio only.
const N: Record<string, number> = {};
["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"].forEach((n, i) => {
  for (let o = 2; o <= 6; o++) N[n + o] = 440 * Math.pow(2, (i - 9 + (o - 4) * 12) / 12);
});
// Jingle Bells chorus + Silent Night opening, [note, beats]
const MELODY: [string | null, number][] = [
  ["E5",1],["E5",1],["E5",2],["E5",1],["E5",1],["E5",2],["E5",1],["G5",1],["C5",1.5],["D5",0.5],["E5",4],
  ["F5",1],["F5",1],["F5",1.5],["F5",0.5],["F5",1],["E5",1],["E5",1],["E5",0.5],["E5",0.5],["E5",1],["D5",1],["D5",1],["E5",1],["D5",2],["G5",2],
  ["G5",1.5],["A5",0.5],["G5",1],["E5",3],["G5",1.5],["A5",0.5],["G5",1],["E5",3],[null,2],["D6",2],["D6",1],["B5",3],["C6",2],["C6",1],["G5",3],[null,2],
];
const CHORDS = [["C4","E4","G4","B4"],["A3","C4","E4","G4"],["D4","F4","A4","C5"],["G3","B3","D4","F4"]];
const BPM = 76;

export default function Music() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [on, setOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const master = useRef<GainNode | null>(null);

  useEffect(() => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    ctxRef.current = ctx;
    const out = ctx.createGain(); out.gain.value = 0.55; master.current = out;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
    out.connect(lp).connect(ctx.destination);

    // vinyl crackle
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0004 ? (Math.random() - 0.5) * 0.6 : 0);
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true; noise.connect(out); noise.start();

    const beat = 60 / BPM;
    const tone = (f: number, t: number, dur: number, vol: number, type: OscillatorType) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 12 - 6;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    };
    const kick = (t: number) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.32);
    };
    const hat = (t: number) => {
      const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain(); const hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 7000; g.gain.setValueAtTime(1.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      s.connect(hp).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + 0.06);
    };

    let next = ctx.currentTime + 0.1, mi = 0, mt = 0, bar = 0, step = 0;
    const timer = window.setInterval(() => {
      while (next < ctx.currentTime + 0.4) {
        const swing = step % 2 ? beat * 0.08 : 0;
        const t = next + swing;
        if (step % 8 === 0) CHORDS[bar % 4].forEach((n) => tone(N[n], t, beat * 4, 0.05, "triangle"));
        if (step % 8 === 0) tone(N[CHORDS[bar % 4][0]] / 2, t, beat * 3, 0.12, "sine");
        if (step % 4 === 0) kick(t);
        if (step % 4 === 2) hat(t);
        if (step % 2 === 1) hat(t);
        if (mt <= 0) {
          const [n, len] = MELODY[mi % MELODY.length];
          if (n) tone(N[n] / 2, t, beat * len * 0.9, 0.07, "sine");
          mt = len * 2; mi++;
        }
        mt--; step++; if (step % 8 === 0) bar++;
        next += beat / 2;
      }
    }, 100);

    const start = () => ctx.resume().then(() => setOn(ctx.state === "running"));
    start();
    const evs = ["pointerdown", "keydown", "touchstart", "scroll", "wheel"];
    const unlock = () => { start(); if (ctx.state === "running") evs.forEach((e) => window.removeEventListener(e, unlock)); };
    evs.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => { clearInterval(timer); evs.forEach((e) => window.removeEventListener(e, unlock)); ctx.close(); };
  }, []);

  const toggle = () => {
    const m = !muted; setMuted(m);
    if (master.current) master.current.gain.value = m ? 0 : 0.55;
    ctxRef.current?.resume().then(() => setOn(true));
  };
  return (
    <button onClick={toggle} className="glass rounded-full px-3 py-1.5 text-xs font-semibold" aria-label="Toggle music">
      {!on ? "🔇 Tap anywhere for music" : muted ? "🔇 Music off" : "🎶 Lo-fi carols"}
    </button>
  );
}
