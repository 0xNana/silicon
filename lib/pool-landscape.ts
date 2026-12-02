import type { Pool } from "./market";

export const lenses = [
  { id: "all", label: "All pools", detail: "Compare the pools in the current feed before opening a token." },
  { id: "momentum", label: "Active buyers", detail: "At least $10k in liquidity, 25 swaps, and 60% buys." },
  { id: "thin", label: "Low liquidity", detail: "Pools with less than $10k in liquidity." },
  { id: "holders", label: "Concentrated holdings", detail: "The top ten holders control at least half the supply." },
] as const;
export type Lens = typeof lenses[number]["id"];

export const holderColors = { concentrated: "#f5a46e", covered: "#b4e1a7", unknown: "#d2bd92" } as const;
export type HolderColor = keyof typeof holderColors;
export interface LandscapePoint {
  pool: Pool;
  liquidity: number;
  buyShare: number;
  turnover: number;
  swaps: number;
  holderColor: HolderColor;
}

export function landscapePoints(pools: Pool[]): LandscapePoint[] {
  return pools.flatMap(pool => {
    const { liquidity, volume, buys, sells, concentration } = pool;
    if (liquidity === null || liquidity <= 0 || volume === null || volume < 0 || buys === null || sells === null || buys < 0 || sells < 0 || buys + sells === 0) return [];
    return [{
      pool, liquidity, buyShare: buys / (buys + sells), turnover: volume / liquidity, swaps: buys + sells,
      holderColor: concentration === null ? "unknown" : concentration >= 50 ? "concentrated" : "covered",
    }];
  });
}

export function matchesLens(point: LandscapePoint, lens: Lens) {
  switch (lens) {
    case "momentum": return point.liquidity >= 10_000 && point.swaps >= 25 && point.buyShare >= .6;
    case "thin": return point.liquidity < 10_000;
    case "holders": return point.holderColor === "concentrated";
    default: return true;
  }
}

export const liquidityTicks = [100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000];
export const turnoverTicks = [0, 1, 4, 15, 63, 255];
export const liquidityPosition = (value: number) => Math.max(0, Math.min(1, (Math.log10(value) - 2) / 5));
export const turnoverPosition = (value: number) => Math.max(0, Math.min(1, Math.log2(1 + value) / 8));
