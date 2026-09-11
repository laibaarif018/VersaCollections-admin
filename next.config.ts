import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone (or any device) on the LAN load dev-mode JS chunks from this
  // machine's LAN IP — Next 16 blocks cross-origin dev resource requests by
  // default, since "localhost" is the only origin assumed safe otherwise.
  allowedDevOrigins: ["192.168.8.238"],
  // Emits a self-contained .next/standalone build (server.js + only the
  // node_modules it actually needs) so the Docker image doesn't need to
  // carry the full node_modules tree or run `next start`.
  output: "standalone",
};

export default nextConfig;
