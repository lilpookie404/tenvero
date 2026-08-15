import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@tenvero/ui', '@tenvero/contracts', '@tenvero/api-client'],
}

export default nextConfig
