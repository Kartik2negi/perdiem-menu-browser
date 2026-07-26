/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Square item images come from square-catalog-sandbox.s3.amazonaws.com (and prod equivalents).
    // Restricting remote patterns avoids becoming an open image proxy (SSRF-adjacent hygiene).
    remotePatterns: [
      { protocol: "https", hostname: "square-catalog-sandbox.s3.amazonaws.com" },
      { protocol: "https", hostname: "square-catalog-production.s3.amazonaws.com" },
      { protocol: "https", hostname: "items-images-production.s3.us-west-2.amazonaws.com" },
      { protocol: "https", hostname: "items-images-sandbox.s3.us-west-2.amazonaws.com" },
    ],
  },
};

module.exports = nextConfig;
