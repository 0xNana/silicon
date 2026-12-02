import { ArrowUp, ArrowUpRight, Database } from "lucide-react";
import { Brand } from "./brand";

export function Footer() {
  return <footer id="data-source" className="app-footer" tabIndex={-1}>
    <div className="footer-content">
      <div className="footer-overview">
        <Brand />
        <p>Research live Solana pools, trading activity, and who holds the supply.</p>
      </div>
      <section className="footer-attribution" aria-labelledby="footer-source-title">
        <div className="app-footer-source">
          <span className="footer-source-icon"><Database size={18} aria-hidden="true" /></span>
          <div>
            <h2 id="footer-source-title">Market data</h2>
            <a className="footer-provider" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
              Powered by CoinGecko API <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <p>Source for Solana pool prices, liquidity, swaps, and holder data.</p>
        <a className="footer-docs" href="https://docs.coingecko.com/reference/endpoint-overview" target="_blank" rel="noreferrer">
          API documentation <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </section>
    </div>
    <div className="footer-bottom">
      <span>Solana mainnet</span>
      <a href="#main">Back to top <ArrowUp size={14} aria-hidden="true" /></a>
    </div>
  </footer>;
}
