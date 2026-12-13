import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

// Lets `next dev` use local copies of the Cloudflare D1 database and KV namespace (stored under .wrangler/).
if (process.argv.includes("dev")) initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "6mb" }, inlineCss: true },
  poweredByHeader: false,
  // Build and development tools that end up in the server file trace but never run on the site. Left in, the
  // Cloudflare build would pack their WebAssembly files (Prisma's CLI engines, PGlite) into the Worker.
  outputFileTracingExcludes: {
    "/**": [
      "node_modules/prisma/**", "node_modules/@prisma/dev/**", "node_modules/@prisma/studio-core/**", "node_modules/@electric-sql/**",
      "node_modules/wrangler/**", "node_modules/miniflare/**", "node_modules/workerd/**", "node_modules/@cloudflare/workerd-*/**",
      "node_modules/esbuild/**", "node_modules/@esbuild/**", "node_modules/typescript/**", "node_modules/eslint*/**", "node_modules/@typescript-eslint/**",
    ],
  },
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
