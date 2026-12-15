import type { NextConfig } from "next";

// `npm run package` sets KUHP_STANDALONE=1 to build a self-contained server
// into a separate folder, leaving the normal .next build untouched.
const standalone = process.env.KUHP_STANDALONE === "1";

const nextConfig: NextConfig = {
  // node:sqlite is built-in; no native external package needed.
  ...(standalone ? { output: "standalone" as const, distDir: ".next-standalone" } : {}),
  webpack: (config, { dev }) => {
    if (dev) {
      // SQLite writes (bookmarks, search history, WAL) must not trigger Fast Refresh.
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/data/**", "**/test-results/**", "**/playwright-report/**", "**/dist/**", "**/.next-standalone/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
