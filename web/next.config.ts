import type { NextConfig } from "next";

// When NEXT_PUBLIC_API_PROXY=1 the browser talks to this website at /backend/... and Next.js forwards
// those calls to the real backend (NEXT_PUBLIC_API_URL). To the browser everything is one site, so
// the SameSite=Strict refresh cookie works even when the backend lives elsewhere (e.g. the cloud
// backend while running on localhost). Leave it off when the backend is on the same site.
const apiTarget = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/$/, "");
const useApiProxy = process.env.NEXT_PUBLIC_API_PROXY === "1" && apiTarget.length > 0;

const nextConfig: NextConfig = {
  // Self-contained server output, used by the Docker image that runs on Cloud Run (see Dockerfile).
  output: "standalone",
  async rewrites() {
    return useApiProxy ? [{ source: "/backend/:path*", destination: `${apiTarget}/:path*` }] : [];
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // The home page background is the same Unsplash photo the mobile app uses.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-1600093463592-8e36ae95ef56",
      },
    ],
  },
  turbopack: {
    // The mobile app one folder up has its own bun.lock; without this Next.js guesses that folder is the project root.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
