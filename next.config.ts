import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Server actions are enabled by default in Next.js 14+
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
};

export default nextConfig;
