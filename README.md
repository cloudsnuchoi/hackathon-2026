# GRAND SLOT XMAS 🎰🎄

A Christmas slot machine set in a living, isometric neon-sunset city. Pull the lever, mint an animated 2.5D holographic relic card, tilt and share it, and climb a real-time global leaderboard.

Built for Supabase Builder Day (Seoul).

- **Live:** https://hackathon-2026-olive.vercel.app
- **Stack:** Next.js (App Router) · Tailwind CSS · Supabase Postgres + Realtime · Vercel

## How Supabase is used
- **Postgres function `hk_pull_slot`** rolls the reels, rarity and score server-side (`security definer`), so scores cannot be forged from the browser. The table only allows public reads.
- **Realtime `postgres_changes`** streams new pulls into the leaderboard live.
- **Realtime Presence** powers the "builders spinning live" counter.

## Features
- 3-reel slot: MYTHIC (3 match, 900–999) · RARE (2 match, 500–799) · COMMON (100–499)
- Procedural SVG relic generated from seed, material, aura and rarity
- Pure CSS 3D card tilt, holo foil, reveal flip, confetti — no 3D libraries
- Synthesized afro-house carol loop and sound effects via Web Audio — no audio files
- Share links: `/?card=<id>`

## Run locally
```bash
cp .env.example .env.local   # fill in your Supabase URL and publishable key
npm install
npm run dev
```
