import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  // @numis/shared se publica como TypeScript fuente dentro del monorepo.
  transpilePackages: ['@numis/shared'],
};

export default nextConfig;
