import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/generate-image': ['./public/fonts/*.ttf'],
    '/api/cron/daily-post': ['./public/fonts/*.ttf'],
    '/api/upload-template': ['./public/fonts/*.ttf'],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
