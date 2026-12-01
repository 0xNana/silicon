"use client";

import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { useWatchlist } from "@/components/watchlist";
import { PoolTable } from "@/components/pool-table";
import { Button } from "@/components/ui/button";

export default function Watchlist() {
  const pools = useWatchlist();
  return <div className="subpage"><div className="eyebrow"><Star size={14} /> Saved tokens</div><h1>Watchlist</h1>
    <p className="muted">Your saved Solana tokens, stored in this browser. Prices reflect when each token was saved.</p>
    <section className="panel watch-panel" aria-label="Saved pools">
      {pools.length ? <><p className="table-note">{pools.length} saved {pools.length === 1 ? "token" : "tokens"}</p><PoolTable pools={pools} now={Date.now()} /></>
        : <div className="empty"><Star size={27} /><h2>No saved tokens yet</h2><p>Star a token in the discovery feed to add it here.</p><Button asChild className="primary"><Link href="/">Explore pools <ArrowRight size={15} /></Link></Button></div>}
    </section>
  </div>;
}
