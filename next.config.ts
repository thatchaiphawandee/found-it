import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents is off on purpose: every page that reads the session renders
  // per request, which is simpler to reason about for this app.
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // images up to 5 MB + form fields
  },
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
