import type { Metadata } from "next";
import { Footer, Header } from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Silicon — Solana Discovery Terminal", template: "%s · Silicon" },
  description: "Discover new and trending Solana pools with liquidity, volume, and holder data.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header /><main id="main" className="container">{children}</main><Footer />
  </body></html>;
}
