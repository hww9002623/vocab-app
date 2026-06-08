import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["*.192.168.10.*"],
  reactStrictMode: true,
};

export default nextConfig;
