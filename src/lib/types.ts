export type Card = {
  id: string;
  player_name: string;
  country: string;
  material: "Crystal" | "Gold" | "Obsidian";
  aura: "Aurora" | "Crimson" | "Frost";
  reels: string[];
  rarity: "MYTHIC" | "RARE" | "COMMON";
  score: number;
  seed: number;
  created_at: string;
  gifts?: number;
};
export const SYMBOLS = ["🎄", "⚡", "⭐", "💎", "❄️", "🎁"];
export const COUNTRIES = ["🇰🇷 Seoul", "🇯🇵 Tokyo", "🇺🇸 SF", "🇬🇧 London", "🇸🇬 Singapore", "🇩🇪 Berlin", "🌍 Global"];
export const MATERIALS = ["Crystal", "Gold", "Obsidian"] as const;
export const AURAS = ["Aurora", "Crimson", "Frost"] as const;

export type City = { country: string; pulls: number; mythics: number; total: number; best: number };
