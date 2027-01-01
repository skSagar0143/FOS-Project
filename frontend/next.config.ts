import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow restaurant subdomains such as ts-kitchen.localhost during local development.
  allowedDevOrigins: ["*.localhost"],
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
