"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AURAS, COUNTRIES, MATERIALS, SYMBOLS, type Card } from "@/lib/types";
import RelicCard from "./RelicCard";
import Music from "./Music";
import { sfx } from "@/lib/sfx";

const T = "hk_relic_cards";

export default function Holoslot() {
  const [name, setName] = useState("");
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [material, setMaterial] = useState<(typeof MATERIALS)[number]>("Crystal");
  const [aura, setAura] = useState<(typeof AURAS)[number]>("Aurora");
  const [reels, setReels] = useState(["🎄", "⭐", "🎁"]);
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false]);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [board, setBoard] = useState<Card[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [live, setLive] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [shake, setShake] = useState("");
  const [fx, setFx] = useState<{ key: number; rarity: Card["rarity"]; rain: { e: string; l: number; s: number; d: number; t: number }[] } | null>(null);
  const bump = (k: string, ms: number) => { setShake(k); setTimeout(() => setShake(""), ms); };

  const loadBoard = useCallback(async () => {
    const { data } = await supabase.from(T).select("*").order("score", { ascending: false }).order("created_at", { ascending: false }).limit(30);
    if (data) setBoard(data as Card[]);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("hk_name");
    if (saved) setName(saved);
    loadBoard();
    const id = new URLSearchParams(window.location.search).get("card");
    if (id) supabase.from(T).select("*").eq("id", id).maybeSingle().then(({ data }) => data && setCard(data as Card));

    const ch = supabase.channel("holoslot-live", { config: { presence: { key: crypto.randomUUID() } } });
    ch.on("postgres_changes", { event: "INSERT", schema: "public", table: T }, (p) => {
      const c = p.new as Card;
      setBoard((b) => [c, ...b.filter((x) => x.id !== c.id)].sort((a, z) => z.score - a.score).slice(0, 30));
      setFlash(c.id); setTimeout(() => setFlash(null), 2500);
      if (c.rarity === "MYTHIC") { setToast(`🎉 ${c.player_name} hit a MYTHIC jackpot! (${c.score})`); setTimeout(() => setToast(null), 3500); }
    })
      .on("presence", { event: "sync" }, () => setLive(Math.max(1, Object.keys(ch.presenceState()).length)))
      .subscribe((s) => { if (s === "SUBSCRIBED") ch.track({ at: Date.now() }); });
    return () => { supabase.removeChannel(ch); };
  }, [loadBoard]);

  const pull = async () => {
    if (busy) return;
    const n = name.trim() || "Anonymous Elf";
    localStorage.setItem("hk_name", n);
    setBusy(true); setErr(null); setSpinning([true, true, true]); setFx(null);
    sfx.lever(); bump("shake-s", 260);
    let tk = 0;
    const ticker = setInterval(() => { sfx.tick(tk++); setReels((r) => r.map((v, i) => (spinRef.current[i] ? SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)] : v))); }, 70);
    spinRef.current = [true, true, true];
    const started = Date.now();
    const { data, error } = await supabase.rpc("hk_pull_slot", { p_name: n, p_country: country, p_material: material, p_aura: aura });
    const wait = Math.max(0, 700 - (Date.now() - started));
    await new Promise((r) => setTimeout(r, wait));
    if (error || !data) {
      clearInterval(ticker); spinRef.current = [false, false, false]; setSpinning([false, false, false]); setBusy(false);
      setErr("Could not reach the North Pole. Try again!"); return;
    }
    const c = data as Card;
    for (let i = 0; i < 3; i++) {
      await new Promise((r) => setTimeout(r, i === 0 ? 0 : 400));
      spinRef.current[i] = false;
      setReels((r) => r.map((v, k) => (k === i ? c.reels[i] : v)));
      setSpinning((s) => s.map((v, k) => (k === i ? false : v)));
      sfx.stop(i); bump("shake-s", 260);
    }
    sfx.win(c.rarity);
    const pool = c.rarity === "MYTHIC" ? ["💎", "⭐", "🎁", "🎄", "🪙", "✨", ...c.reels] : c.rarity === "RARE" ? ["✨", "⭐", "❄️"] : ["❄️"];
    const count = c.rarity === "MYTHIC" ? 70 : c.rarity === "RARE" ? 26 : 8;
    setFx({ key: Date.now(), rarity: c.rarity, rain: Array.from({ length: count }, () => ({ e: pool[Math.floor(Math.random() * pool.length)], l: Math.random() * 100, s: 1.2 + Math.random() * 2, d: Math.random() * 1.2, t: 1.6 + Math.random() * 1.8 })) });
    if (c.rarity === "MYTHIC") bump("shake-l", 800);
    setTimeout(() => setFx((f) => (f && f.rain.length === count ? null : f)), 4200);
    clearInterval(ticker);
    setCard(c); setBusy(false);
    setBoard((b) => [c, ...b.filter((x) => x.id !== c.id)].sort((a, z) => z.score - a.score).slice(0, 30));
    window.history.replaceState(null, "", `/?card=${c.id}`);
    if (window.innerWidth < 1024) setTimeout(() => stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
  };
  const spinRef = useRef([false, false, false]);

  const pick = (c: Card) => {
    sfx.click();
    setCard(c);
    window.history.replaceState(null, "", `/?card=${c.id}`);
    if (window.innerWidth < 1024) stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const result = card && !busy ? card.rarity : null;

  return (
    <div className={`relative z-10 min-h-screen px-3 py-4 sm:px-6 ${shake}`}>
      {fx && (
        <div key={fx.key} className={`fx fx-${fx.rarity.toLowerCase()}`}>
          <div className="fx-flash" />
          {fx.rarity === "MYTHIC" && <div className="fx-rays" />}
          <div className="fx-rain">{fx.rain.map((r, i) => <span key={i} style={{ left: `${r.l}%`, fontSize: `${r.s}rem`, animationDelay: `${r.d}s`, animationDuration: `${r.t}s` }}>{r.e}</span>)}</div>
          {fx.rarity !== "COMMON" && <div className="fx-banner">{fx.rarity === "MYTHIC" ? "JACKPOT!" : "RARE PULL!"}<small>{fx.rarity === "MYTHIC" ? "MYTHIC RELIC MINTED" : "nice one"}</small></div>}
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h1 className="title text-4xl sm:text-6xl">GRAND SLOT <span className="xmas">XMAS</span></h1>
          <p className="subtitle">Christmas in Neon City</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="glass rounded-full px-3 py-1.5 text-xs font-semibold">🟢 {live} builder{live > 1 ? "s" : ""} spinning live</span>
          <Music />
        </div>
      </header>

      {toast && <div className="toast">{toast}</div>}

      <ol className="steps">
        <li><b>1</b><span>Pick your name &amp; traits</span></li>
        <li><b>2</b><span>Pull the lever 🎰</span></li>
        <li><b>3</b><span>Tilt &amp; share your relic card</span></li>
        <li><b>4</b><span>Climb the live board 🏆</span></li>
      </ol>

      <main className="grid gap-4 lg:grid-cols-[340px_1fr_340px] items-start">
        <section className="glass panel p-4 space-y-3">
          <label className="block text-xs font-semibold opacity-80">Player Name
            <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="input mt-1" />
          </label>
          <label className="block text-xs font-semibold opacity-80">Country / City
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="input mt-1">
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div>
            <div className="text-xs font-semibold opacity-80 mb-1">Material</div>
            <div className="flex gap-1.5">{MATERIALS.map((m) => <button key={m} onClick={() => { sfx.click(); setMaterial(m); }} className={`pill ${material === m ? "pill-on" : ""}`}>{m}</button>)}</div>
          </div>
          <div>
            <div className="text-xs font-semibold opacity-80 mb-1">Aura</div>
            <div className="flex gap-1.5">{AURAS.map((a) => <button key={a} onClick={() => { sfx.click(); setAura(a); }} className={`pill ${aura === a ? "pill-on" : ""}`}>{a}</button>)}</div>
          </div>
          <div className={`machine ${busy ? "busy" : ""} ${result ? "res-" + result.toLowerCase() : ""}`}>
            <div className="lights" />
            <div className="flex justify-center gap-2">
              {reels.map((s, i) => <div key={i} className={`reel ${spinning[i] ? "spin" : "land"} ${result && !spinning[i] && reels.filter((x) => x === s).length > 1 ? "win" : ""}`}><span>{s}</span></div>)}
            </div>
            {result && <div className="result-text">{result === "MYTHIC" ? "🎉 JACKPOT! MYTHIC" : result === "RARE" ? "✨ RARE PULL" : "❄️ COMMON"}</div>}
          </div>
          <button onClick={pull} disabled={busy} className="lever">{busy ? "SPINNING..." : "PULL LEVER 🎰"}</button>
          {err && <p className="text-xs text-red-300">{err}</p>}
          <div className="odds">
            <span className="r-mythic">🎄🎄🎄 MYTHIC<br /><b>900–999</b></span>
            <span className="r-rare">🎄🎄⭐ RARE<br /><b>500–799</b></span>
            <span className="r-common">🎄⭐🎁 COMMON<br /><b>100–499</b></span>
          </div>
        </section>

        <section ref={stageRef} className="stage flex justify-center items-center py-2">
          {card ? <RelicCard key={card.id} card={card} /> : (
            <div className="flex flex-col items-center gap-3">
              <div className="card-float"><div className="mystery"><span>?</span><em>YOUR RELIC</em></div></div>
              <p className="glass rounded-full px-4 py-2 text-sm font-semibold text-center">Pull the lever to reveal your holographic relic ✨</p>
            </div>
          )}
        </section>

        <section className="glass panel p-3">
          <h2 className="display text-xl mb-2 flex items-center justify-between">🏆 Global Leaderboard <span className="text-[10px] opacity-60">LIVE</span></h2>
          <ol className="space-y-1 max-h-[70vh] overflow-auto pr-1">
            {board.length === 0 && <li className="text-xs opacity-60">No relics yet — be the first!</li>}
            {board.map((c, i) => (
              <li key={c.id}>
                <button onClick={() => pick(c)} className={`row ${flash === c.id ? "flash" : ""} ${card?.id === c.id ? "row-on" : ""}`}>
                  <span className="w-6 text-right opacity-70">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
                  <span className="flex-1 min-w-0 text-left truncate"><b>{c.player_name}</b> <span className="opacity-70 text-xs">{c.country}</span></span>
                  <span className={`r-${c.rarity.toLowerCase()} text-[10px] font-bold`}>{c.rarity}</span>
                  <span className="w-9 text-right font-mono font-bold">{c.score}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="text-center text-[11px] opacity-60 mt-6">Built with Next.js · Supabase Postgres & Realtime · Vercel</footer>
    </div>
  );
}
