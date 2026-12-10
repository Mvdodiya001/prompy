import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The local preview and some browsers use this hostname instead of localhost.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
