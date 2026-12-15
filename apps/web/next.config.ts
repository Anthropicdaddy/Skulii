import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@school-erp/ui", "@school-erp/lib", "@school-erp/db"],
};

export default nextConfig;
