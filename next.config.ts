import type { NextConfig } from "next";

// Build tĩnh: `next build` xuất ra thư mục out/ (không cần server).
// Static export chưa hỗ trợ cacheComponents / partialPrefetching nên không bật.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
