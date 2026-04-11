/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000", "localhost:3003", "pt.onurduyar.com.tr"],
    },
  },
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
