"use client";

import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { useWatchlist } from "@/components/watchlist";
import { PoolTable } from "@/components/pool-table";
import { Button } from "@/components/ui/button";

export default function Watchlist() {
  const pools = useWatchlist();
  return <div className="subpage"><h1>Watchlist</h1>
    <p className="muted">A list of tokens saved in this browser. Prices reflect when you saved each token.</p>
    <section className="panel watch-panel" aria-label="Saved pools">
      {pools.length ? <><p className="table-note">{pools.length} saved {pools.length === 1 ? "token" : "tokens"}</p><PoolTable pools={pools} now={Date.now()} /></>
        : <div className="empty"><Star size={27} /><h2>No saved tokens yet</h2><p>Star a token in Markets to add it here.</p><Button asChild className="primary"><Link href="/app/markets">Explore pools <ArrowRight size={15} /></Link></Button></div>}
    </section>
  </div>;
}
