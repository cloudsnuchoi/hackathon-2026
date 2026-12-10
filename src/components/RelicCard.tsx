"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Card } from "@/lib/types";

const MAT = {
  Crystal: { a: "#bfe9ff", b: "#6fb8ff", c: "#eaf8ff" },
  Gold: { a: "#ffd66b", b: "#c98a1b", c: "#fff2c4" },
  Obsidian: { a: "#5b5f7a", b: "#16182a", c: "#a9a6ff" },
};
const AURA = { Aurora: ["#38f5b0", "#7c5cff"], Crimson: ["#ff3d5a", "#ff9a3d"], Frost: ["#9fe6ff", "#ffffff"] };
const RAR = {
  MYTHIC: { label: "MYTHIC", cls: "badge-mythic", ring: "#ffd66b" },
  RARE: { label: "RARE", cls: "badge-rare", ring: "#34d399" },
  COMMON: { label: "COMMON", cls: "badge-common", ring: "#9fd8ff" },
};

function rng(seed: number) {
  let s = seed || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function Objet({ card }: { card: Card }) {
  const r = rng(card.seed);
  const m = MAT[card.material] ?? MAT.Crystal;
  const [g1, g2] = AURA[card.aura] ?? AURA.Frost;
  const points = card.rarity === "MYTHIC" ? 8 : card.rarity === "RARE" ? 6 : 5;
  const layers = card.rarity === "MYTHIC" ? 4 : card.rarity === "RARE" ? 3 : 2;
  const id = card.id.slice(0, 6);
  const star = (R: number, rr: number, rot: number) =>
    Array.from({ length: points * 2 }, (_, i) => {
      const ang = (Math.PI * i) / points + rot;
      const rad = i % 2 ? rr : R;
      return `${100 + Math.cos(ang) * rad},${100 + Math.sin(ang) * rad}`;
    }).join(" ");
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <defs>
        <radialGradient id={`bg${id}`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={g1} stopOpacity="0.55" />
          <stop offset="100%" stopColor={g2} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={m.c} />
          <stop offset="50%" stopColor={m.a} />
          <stop offset="100%" stopColor={m.b} />
        </linearGradient>
        <filter id={`gl${id}`}><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <circle cx="100" cy="100" r="95" fill={`url(#bg${id})`}><animate attributeName="r" values="88;97;88" dur="4s" repeatCount="indefinite" /></circle>
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={20 + r() * 160} cy={20 + r() * 160} r={0.8 + r() * 2} fill="#fff">
          <animate attributeName="opacity" values="0.1;1;0.1" dur={`${1.2 + r() * 2.5}s`} begin={`${-r() * 3}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <g filter={`url(#gl${id})`}>
        {Array.from({ length: layers }, (_, L) => {
          const R = 78 - L * 16 - r() * 6;
          const rot = r() * Math.PI;
          return (
            <g key={L} opacity={1 - L * 0.12}>
              <animateTransform attributeName="transform" type="rotate" from={`${L % 2 ? 360 : 0} 100 100`} to={`${L % 2 ? 0 : 360} 100 100`} dur={`${18 + L * 9}s`} repeatCount="indefinite" />
              <polygon points={star(R, R * (0.38 + r() * 0.2), rot)} fill={`url(#m${id})`} stroke={L % 2 ? g1 : m.c} strokeWidth="1" opacity={0.85} />
              {Array.from({ length: points }, (_, k) => {
                const a = (Math.PI * 2 * k) / points + rot;
                return <line key={k} x1="100" y1="100" x2={100 + Math.cos(a) * R} y2={100 + Math.sin(a) * R} stroke={m.c} strokeOpacity="0.5" strokeWidth="0.7" />;
              })}
            </g>
          );
        })}
        <g className="gem"><polygon points="100,70 118,100 100,130 82,100" fill={m.c} opacity="0.9" />
        <polygon points="100,70 118,100 100,100" fill={g1} opacity="0.5" /></g>
      </g>
    </svg>
  );
}

export default function RelicCard({ card, onGift, gifted }: { card: Card; onGift?: () => void; gifted?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ rx: 0, ry: 0, px: 50, py: 50 });
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState(false);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t0 = performance.now(); let raf = 0;
    const tick = (t: number) => { const k = Math.min(1, (t - t0 - 500) / 900); setShown(Math.round(card.score * Math.max(0, 1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [card.score]);
  const confetti = useMemo(() => {
    if (card.rarity === "COMMON") return [];
    const r = rng(card.seed + 7); const n = card.rarity === "MYTHIC" ? 46 : 20;
    const cols = ["#ffd23f", "#ff3d9a", "#2de2e6", "#fff", "#ff9a3d"];
    return Array.from({ length: n }, (_, i) => ({ i, a: r() * Math.PI * 2, d: 120 + r() * 220, c: cols[Math.floor(r() * cols.length)], s: 5 + r() * 7, t: 0.9 + r() * 0.9 }));
  }, [card.seed, card.rarity]);
  const move = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const b = el.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * 100;
    const py = ((e.clientY - b.top) / b.height) * 100;
    setActive(true);
    setT({ rx: -(py - 50) / 2.5, ry: (px - 50) / 2.5, px, py });
  };
  const rar = RAR[card.rarity];
  const share = async () => {
    const url = `${window.location.origin}/?card=${card.id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt("Copy link", url); }
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="card-persp" onPointerMove={move} onPointerLeave={() => { setActive(false); setT({ rx: 0, ry: 0, px: 50, py: 50 }); }} onPointerUp={(e) => e.pointerType !== "mouse" && setActive(false)} style={{ touchAction: "none" }}>
        <div className="confetti">{confetti.map((c) => <span key={c.i} style={{ background: c.c, width: c.s, height: c.s * 0.6, animationDuration: `${c.t}s`, ["--tx" as string]: `${Math.cos(c.a) * c.d}px`, ["--ty" as string]: `${Math.sin(c.a) * c.d}px` }} />)}</div>
        <div className="card-float"><div className="card-reveal">
        <div className={`aura-ring ${card.rarity.toLowerCase()}`} />
        <div ref={ref} className={`relic ${card.rarity.toLowerCase()} ${active ? "" : "idle"}`} style={{ transform: active ? `rotateX(${t.rx}deg) rotateY(${t.ry}deg)` : undefined, ["--px" as string]: `${t.px}%`, ["--py" as string]: `${t.py}%`, ["--ring" as string]: rar.ring }}>
          <div className="relic-bg" />
          <div className="relic-top" style={{ transform: "translateZ(40px)" }}>
            <span className={`badge ${rar.cls}`}>{rar.label}</span>
            <span className="score">{shown}</span>
          </div>
          <div className="relic-art" style={{ transform: "translateZ(70px)" }}><Objet card={card} /></div>
          <div className="relic-meta" style={{ transform: "translateZ(30px)" }}>
            <div className="text-lg font-bold truncate">{card.player_name}</div>
            <div className="text-xs opacity-80">{card.country}</div>
            <div className="text-2xl tracking-widest my-1">{card.reels.join(" ")}</div>
            <div className="flex gap-1.5 justify-center text-[10px] uppercase">
              <span className="tag">{card.material}</span><span className="tag">{card.aura}</span><span className="tag">#{String(card.seed).padStart(4, "0")}</span>
            </div>
          </div>
          <div className="holo" />
          <div className="glare" />
          <div className="sweep" />
        </div>
        </div></div>
      </div>
      <p className="text-[11px] opacity-70 -mt-1">👆 Drag / move over the card to tilt it</p>
      <div className="flex gap-2">
        <button onClick={onGift} disabled={gifted} className={`glass gift-btn rounded-full px-4 py-2 text-sm font-semibold hover:brightness-125 ${gifted ? "gifted" : ""}`}>
          🎁 {gifted ? "Gift sent" : "Send gift"} <b>{card.gifts ?? 0}</b>
        </button>
        <button onClick={share} className="glass rounded-full px-4 py-2 text-sm font-semibold hover:brightness-125">
          {copied ? "✅ Copied!" : "🔗 Share"}
        </button>
      </div>
    </div>
  );
}
