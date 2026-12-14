import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Lets a phone on the same Wi-Fi load the dev scripts (development only).
  // Update the address if this Mac's local IP changes.
  allowedDevOrigins: ["192.168.8.249"],
  async redirects() {
    return [
      {
        source: "/",
        destination: "/portal",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
