import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone (or any device) on the LAN load dev-mode JS chunks from this
  // machine's LAN IP — Next 16 blocks cross-origin dev resource requests by
  // default, since "localhost" is the only origin assumed safe otherwise.
  allowedDevOrigins: ["192.168.8.238"],
};

export default nextConfig;
