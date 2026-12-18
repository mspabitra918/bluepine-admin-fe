import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the workspace root to this folder so Turbopack doesn't walk up to the
  // home directory (which has a stray package-lock.json).
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
