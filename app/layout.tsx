import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Silicon — Market Analytics", template: "%s · Silicon" },
  other: { "page-type": "software", "site-kind": "software" },
  description: "Compare trading activity, liquidity, volume, and holder data across onchain markets.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-type="software"><body>
    <a className="skip-link" href="#main">Skip to content</a>
    {children}
  </body></html>;
}
