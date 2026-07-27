import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit ships its own AFM font data files that must be resolved from
  // node_modules at runtime — keep it out of the server bundle.
  serverExternalPackages: ["pdfkit"],
};

export default nextConfig;
