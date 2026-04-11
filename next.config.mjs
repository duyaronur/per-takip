/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  typescript: {
    // Type checking is handled separately via tsc --noEmit
    // Disabling here reduces build memory usage significantly
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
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
