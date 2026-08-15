import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
  outputFileTracingIncludes: {
    '/*': ['../../node_modules/.pnpm/@swc+helpers@*/node_modules/@swc/helpers/esm/**/*'],
  },
  transpilePackages: ['@tenvero/ui', '@tenvero/contracts', '@tenvero/api-client'],
  rewrites() {
    const apiOrigin = process.env.API_INTERNAL_URL ?? 'http://localhost:4000'
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin.replace(/\/$/u, '')}/api/v1/:path*`,
      },
    ]
  },
}

export default nextConfig
