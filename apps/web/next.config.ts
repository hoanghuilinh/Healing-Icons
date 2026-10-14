import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Icon pages not prerendered at build time read the icon data at runtime: ship it with the function.
  outputFileTracingIncludes: {
    "/icons/*": ["./public/data/**/*", "../../packages/healing-icons/history.json", "../../packages/healing-icons/released-icons.txt"],
  },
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
