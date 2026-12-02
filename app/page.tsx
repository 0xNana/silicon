import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, LayoutGrid, ScanLine, Star } from "lucide-react";
import { Brand } from "@/components/brand";
import { Footer } from "@/components/footer";

const features = [
  {
    title: "Find pools", href: "/app/markets", icon: LayoutGrid,
    description: "Scan new and trending Solana pools. Filter by liquidity, trading volume, and pool age.",
  },
  {
    title: "Compare activity", href: "/app", icon: ScanLine,
    description: "Compare up to three pools by liquidity, buy share, and how much supply the largest wallets hold.",
  },
  {
    title: "Save tokens", href: "/app/watchlist", icon: Star,
    description: "Keep a watchlist and open a token’s price history, holder distribution, and recent trades when you need them.",
  },
] as const;

export default function LandingPage() {
  return <div className="landing">
    <header className="landing-header">
      <div className="landing-wrap">
        <Brand />
        <nav aria-label="Product navigation">
          <a className="landing-nav-link" href="#features">Features</a>
          <Link href="/app" className="button landing-nav-app">Open app <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-wrap landing-hero-grid" data-enter>
          <div className="landing-intro">
            <span className="landing-network"><i aria-hidden="true" /> Solana mainnet</span>
            <h1 id="landing-title">Research<br />Solana pools<span>.</span></h1>
            <p>Find fresh pools, compare trading activity, and check who holds the supply in one workspace.</p>
            <Link href="/app" className="button primary landing-open">Open workspace <ArrowRight size={19} aria-hidden="true" /></Link>
          </div>
          <div className="landing-visual">
            <Link href="/app" className="landing-preview" aria-label="Open interactive chart">
              <Image src="/silicon-research.webp" alt="Silicon Research workspace with the pool activity chart and selected pool details"
                width={1300} height={739} sizes="(max-width: 820px) 92vw, (max-width: 1240px) 60vw, 720px"
                preload unoptimized />
              <span className="landing-preview-action">Open interactive chart <ArrowUpRight size={15} aria-hidden="true" /></span>
            </Link>
          </div>
        </div>
      </section>
      <section id="features" className="landing-wrap landing-features" aria-labelledby="feature-title">
        <h2 id="feature-title">Explore the workspace</h2>
        <div className="landing-feature-grid">
          {features.map(({ title, href, icon: Icon, description }) => <Link className="landing-feature" href={href} key={href}>
            <div className="landing-feature-icon"><Icon size={22} aria-hidden="true" /><ArrowUpRight size={18} aria-hidden="true" /></div>
            <h3>{title}</h3>
            <p>{description}</p>
          </Link>)}
        </div>
      </section>
    </main>
    <Footer />
  </div>;
}
