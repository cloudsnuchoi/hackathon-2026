"use client";
import { useEffect, useMemo, useState } from "react";

type Prop = { x: number; y: number; e: string; s: number };
type Npc = { id: number; e: string; x: number; y: number; dur: number; flip: boolean };

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export default function Village() {
  const props = useMemo<Prop[]>(() => {
    const r = rng(42);
    const out: Prop[] = [];
    for (let i = 0; i < 22; i++) out.push({ x: r() * 100, y: r() * 100, e: "🎄", s: 2 + r() * 2.2 });
    for (let i = 0; i < 20; i++) out.push({ x: r() * 100, y: r() * 100, e: "🌴", s: 2.6 + r() * 2.4 });
    const houses = [[22, 30], [70, 22], [30, 75], [78, 70], [50, 50]];
    houses.forEach(([x, y], i) => out.push({ x: x + (i === 4 ? 8 : 0), y: y + (i === 4 ? 8 : 0), e: ["🏨", "🏩", "🏠", "🏪", "🎡"][i], s: 4.4 }));
    for (let i = 0; i < 10; i++) out.push({ x: r() * 100, y: r() * 100, e: "🎁", s: 1.4 });
    for (let i = 0; i < 6; i++) out.push({ x: r() * 100, y: r() * 100, e: "🏮", s: 1.5 });
    return out.sort((a, b) => a.x + a.y - (b.x + b.y));
  }, []);

  const [npcs, setNpcs] = useState<Npc[]>(() => {
    const kinds = ["🎅", "🎅", "🧝", "🧝‍♀️", "🧝", "🤶", "⛄", "🦌", "🦌", "🧑‍🎄", "🧝‍♂️", "🎅🏻"];
    return kinds.map((e, id) => ({ id, e, x: 10 + ((id * 37) % 80), y: 10 + ((id * 53) % 80), dur: 4, flip: false }));
  });

  useEffect(() => {
    const t = setInterval(() => {
      setNpcs((list) =>
        list.map((n) => {
          if (Math.random() < 0.45) return n; // idle a bit
          const nx = Math.min(95, Math.max(5, n.x + (Math.random() - 0.5) * 30));
          const ny = Math.min(95, Math.max(5, n.y + (Math.random() - 0.5) * 30));
          const dist = Math.hypot(nx - n.x, ny - n.y);
          return { ...n, x: nx, y: ny, dur: Math.max(2, dist / 4), flip: nx - n.x + (ny - n.y) * -1 < 0 };
        })
      );
    }, 2600);
    return () => clearInterval(t);
  }, []);

  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    const h = (e: Event) => setNames((e as CustomEvent<string[]>).detail ?? []);
    window.addEventListener("hk-names", h);
    return () => window.removeEventListener("hk-names", h);
  }, []);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const mm = (e: PointerEvent) => setTilt({ x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 });
    const or = (e: DeviceOrientationEvent) => setTilt({ x: ((e.gamma ?? 0) / 45) * 0.5, y: (((e.beta ?? 45) - 45) / 45) * 0.5 });
    window.addEventListener("pointermove", mm);
    window.addEventListener("deviceorientation", or);
    return () => { window.removeEventListener("pointermove", mm); window.removeEventListener("deviceorientation", or); };
  }, []);

  const up = "rotateZ(45deg) rotateX(-58deg)"; // counter-rotate sprites to stand upright
  return (
    <div className="village-root" aria-hidden>
      <div className="sky" />
      <div className="aurora" />
      <div className="stars" />
      <div className="sun" />
      <div className="skyline" />
      <div className="haze" />
      <div className="iso-wrap" style={{ transform: `translate(-50%,-50%) rotateX(${58 - tilt.y * 6}deg) rotateZ(${-45 + tilt.x * 8}deg)` }}>
        <div className="ground">
          <div className="path path-a" />
          <div className="path path-b" />
          <div className="pond" />
          {["🚗", "🚓", "🏎️", "🛻"].map((c, i) => (
            <div key={c} className={`sprite car car-${i}`} style={{ transform: `${up} translateY(-40%)` }}><span>{c}</span><i className="shadow" /></div>
          ))}
          {props.map((p, i) => (
            <div key={i} className="sprite" style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: `${p.s}rem`, transform: `${up} translateY(-40%)` }}>
              <span className={p.e === "🏮" ? "glow" : p.e === "🎄" || p.e === "🌴" ? "tree" : ""}>{p.e}</span>
              <i className="shadow" />
            </div>
          ))}
          {npcs.map((n, ni) => (
            <div key={n.id} className="sprite npc" style={{ left: `${n.x}%`, top: `${n.y}%`, transition: `left ${n.dur}s linear, top ${n.dur}s linear`, transform: `${up} translateY(-40%)` }}>
              {names[ni] && <b className="npc-name">{names[ni]}</b>}
              <span className="walk" style={{ display: "inline-block", transform: n.flip ? "scaleX(-1)" : undefined }}>{n.e}</span>
              <i className="shadow" />
            </div>
          ))}
        </div>
      </div>
      <Snow />
      <div className="vignette" />
    </div>
  );
}

function Snow() {
  const flakes = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 90 }, (_, i) => ({
      left: r() * 100, size: 2 + r() * 5, dur: 7 + r() * 12, delay: -r() * 20, drift: (r() - 0.5) * 80, o: 0.35 + r() * 0.6, i,
    }));
  }, []);
  return (
    <div className="snow">
      {flakes.map((f) => (
        <span key={f.i} style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.o, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--drift" as string]: `${f.drift}px` }} />
      ))}
    </div>
  );
}
