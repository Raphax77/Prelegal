import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.56.1"],
  output: "export",
  trailingSlash: true,
};

export default nextConfig;
