import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite is built-in; no native external package needed.
  webpack: (config, { dev }) => {
    if (dev) {
      // SQLite writes (bookmarks, search history, WAL) must not trigger Fast Refresh.
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/data/**", "**/test-results/**", "**/playwright-report/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
