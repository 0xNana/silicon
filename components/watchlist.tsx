"use client";
import { useSyncExternalStore } from "react";
import { Star } from "lucide-react";
import type { Pool } from "@/lib/market";
import { Button } from "./ui/button";

const key = "silicon-watchlist";
const empty: Pool[] = [];
let previous: string | null = null;
let snapshot = empty;

function savedPools() {
  try {
    const stored = localStorage.getItem(key);
    if (stored !== previous) {
      const parsed: unknown = JSON.parse(stored ?? "[]");
      snapshot = Array.isArray(parsed) ? parsed.filter((pool): pool is Pool => typeof pool?.address === "string" && typeof pool?.symbol === "string") : empty;
      previous = stored;
    }
    return snapshot;
  } catch { return empty; }
}
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(key, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(key, listener);
  };
}
export function useWatchlist() { return useSyncExternalStore(subscribe, savedPools, () => empty); }
export function WatchButton({ pool, detailed = false }: { pool: Pool; detailed?: boolean }) {
  const saved = useWatchlist().some(item => item.address === pool.address);
  return <Button className={`${detailed ? "" : "icon-button"} ${saved ? "saved" : ""}`} aria-label={`${saved ? "Remove" : "Add"} ${pool.symbol} ${saved ? "from" : "to"} watchlist`}
    aria-pressed={saved} onClick={(event) => {
      const list = savedPools();
      const exists = list.some(item => item.address === pool.address);
      try {
        localStorage.setItem(key, JSON.stringify(exists ? list.filter(item => item.address !== pool.address) : [...list, pool]));
        window.dispatchEvent(new Event(key));
      } catch { event.currentTarget.blur(); }
    }}><Star size={detailed ? 17 : 15} fill={saved ? "currentColor" : "none"} />{detailed && (saved ? "Watching" : "Watch token")}</Button>;
}
