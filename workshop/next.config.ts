import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workshop VM: opened via https://<host>:8443 (Caddy -> localhost:3000)
  allowedDevOrigins: ["**.cloudapp.azure.com"],
  /* config options here */
  // Self-contained server, only for the Docker image: `next start` does not support it
  ...(process.env.BUILD_STANDALONE ? { output: "standalone" } : {}),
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
