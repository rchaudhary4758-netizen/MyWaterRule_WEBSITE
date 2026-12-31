import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@my-water-rule/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
