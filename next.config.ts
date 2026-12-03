import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The project does not ship an ESLint configuration; type checking is enforced
  // by `npx tsc --noEmit` in CI, which runs before `next build`.
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
