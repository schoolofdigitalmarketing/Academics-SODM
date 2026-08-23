import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only Prisma genuinely needs to stay external — its query engine is a native
  // binary that cannot be bundled. Anything listed here is copied into the
  // serverless function whole, with no tree-shaking, and counts against
  // Vercel's 250 MB unzipped limit; everything else bundles fine.
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
