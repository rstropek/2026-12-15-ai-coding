import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workshop VM: opened via https://<host>:8443 (Caddy -> localhost:3000)
  allowedDevOrigins: ["**.cloudapp.azure.com"],
  /* config options here */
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
