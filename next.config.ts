import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [
      { source: "/research", destination: "/app", permanent: true },
      { source: "/app/research", destination: "/app", permanent: true },
      { source: "/watchlist", destination: "/app/watchlist", permanent: true },
      { source: "/token/:address", destination: "/app/token/:address", permanent: true },
    ];
  },
};

export default config;
