import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "6mb" }, inlineCss: true },
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 60 * 60 * 24 * 31 },
  async headers() {
    return [{ source: "/images/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] }];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async redirects() {
    return [
      // Browsers ask for /favicon.ico on their own; pages link the real icon directly.
      { source: "/favicon.ico", destination: "/images/favicon.png", permanent: true },
      {
        source: "/",
        has: [{ type: "header", key: "accept-language", value: "ar.*" }],
        destination: "/ar",
        permanent: false,
      },
      { source: "/", destination: "/en", permanent: false },
    ];
  },
};

export default nextConfig;
