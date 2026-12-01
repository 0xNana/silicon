"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Compass, Star } from "lucide-react";

export function Mark() { return <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>; }
export function Solana() { return <span className="solana-mark" aria-hidden="true"><i /><i /><i /></span>; }
export function Header() {
  const path = usePathname();
  const saved = path === "/watchlist";
  return <header className="site-header"><div className="header-inner">
    <Link href="/" className="brand" aria-label="Silicon home"><Mark />silicon<span>.</span></Link>
    <nav aria-label="Main navigation">
      <Link href="/" aria-current={path === "/" ? "page" : undefined} className={!saved ? "active" : ""}><Compass size={16} /> Discover</Link>
      <Link href="/watchlist" aria-current={saved ? "page" : undefined} className={saved ? "active" : ""}><Star size={16} /> Watchlist</Link>
    </nav>
    <div className="network-badge"><Solana /> <span>Solana</span></div>
  </div></header>;
}
export function Footer() {
  return <footer className="site-footer"><div><Link href="/" className="footer-brand"><Mark /> Silicon</Link><span>Solana discovery terminal</span></div>
    <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data by Coingecko API <ArrowUpRight size={13} /></a>
  </footer>;
}
