"use client";
import { useRef, useState } from "react";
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
      <circle cx="100" cy="100" r="95" fill={`url(#bg${id})`} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={20 + r() * 160} cy={20 + r() * 160} r={0.6 + r() * 1.6} fill="#fff" opacity={0.4 + r() * 0.6} />
      ))}
      <g filter={`url(#gl${id})`}>
        {Array.from({ length: layers }, (_, L) => {
          const R = 78 - L * 16 - r() * 6;
          const rot = r() * Math.PI;
          return (
            <g key={L} opacity={1 - L * 0.12}>
              <polygon points={star(R, R * (0.38 + r() * 0.2), rot)} fill={`url(#m${id})`} stroke={L % 2 ? g1 : m.c} strokeWidth="1" opacity={0.85} />
              {Array.from({ length: points }, (_, k) => {
                const a = (Math.PI * 2 * k) / points + rot;
                return <line key={k} x1="100" y1="100" x2={100 + Math.cos(a) * R} y2={100 + Math.sin(a) * R} stroke={m.c} strokeOpacity="0.5" strokeWidth="0.7" />;
              })}
            </g>
          );
        })}
        <polygon points="100,70 118,100 100,130 82,100" fill={m.c} opacity="0.9" />
        <polygon points="100,70 118,100 100,100" fill={g1} opacity="0.5" />
      </g>
    </svg>
  );
}

export default function RelicCard({ card }: { card: Card }) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ rx: 0, ry: 0, px: 50, py: 50 });
  const [copied, setCopied] = useState(false);
  const move = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const b = el.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * 100;
    const py = ((e.clientY - b.top) / b.height) * 100;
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
      <div className="card-persp" onPointerMove={move} onPointerLeave={() => setT({ rx: 0, ry: 0, px: 50, py: 50 })} style={{ touchAction: "none" }}>
        <div ref={ref} className={`relic ${card.rarity.toLowerCase()}`} style={{ transform: `rotateX(${t.rx}deg) rotateY(${t.ry}deg)`, ["--px" as string]: `${t.px}%`, ["--py" as string]: `${t.py}%`, ["--ring" as string]: rar.ring }}>
          <div className="relic-bg" />
          <div className="relic-top" style={{ transform: "translateZ(40px)" }}>
            <span className={`badge ${rar.cls}`}>{rar.label}</span>
            <span className="score">{card.score}</span>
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
        </div>
      </div>
      <button onClick={share} className="glass rounded-full px-4 py-2 text-sm font-semibold hover:brightness-125">
        {copied ? "✅ Link copied!" : "🔗 Copy Share Link"}
      </button>
    </div>
  );
}
