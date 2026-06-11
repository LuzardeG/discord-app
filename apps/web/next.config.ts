import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@discord/database", "@discord/shared"],
  images: {
    remotePatterns: [{ protocol: "http", hostname: "localhost" }],
    unoptimized: true,
  },
  async rewrites() {
    return [
      { source: "/channels/@me", destination: "/channels/dm" },
      { source: "/channels/@me/:path*", destination: "/channels/dm/:path*" },
    ];
  },
};

export default nextConfig;
