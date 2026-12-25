import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // gunnthor.is redirects to www.gunnthor.is at the Vercel domain level;
  // this keeps trailing-slash behaviour predictable for canonical URLs.
  trailingSlash: false,
  async headers() {
    return [
      {
        // Screen recordings carry their capture date in the file name, and a
        // new recording gets a new name, so they never change in place.
        source: "/clips/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
