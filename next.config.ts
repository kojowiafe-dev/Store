import { networkInterfaces } from 'node:os';
import type { NextConfig } from 'next';

/**
 * Dev only: let phones on the same Wi-Fi open the dev server via this
 * machine's LAN IP (e.g. http://10.x.x.x:3000). Without this, Next blocks the
 * dev-only requests from non-localhost origins and the page never hydrates.
 * Extra hosts can be added with DEV_ALLOWED_ORIGINS=host1,host2.
 */
function lanDevOrigins(): string[] {
  const lanIps = Object.values(networkInterfaces())
    .flat()
    .filter((iface) => iface && iface.family === 'IPv4' && !iface.internal)
    .map((iface) => iface!.address);
  const extra = (process.env.DEV_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);
  return [...new Set([...lanIps, ...extra])];
}

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  ...(process.env.NODE_ENV !== 'production' ? { allowedDevOrigins: lanDevOrigins() } : {}),
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '54321',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  async redirects() {
    return [
      // The Gen Z about page was trialled at /about-v2 before becoming /about.
      { source: '/about-v2', destination: '/about', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          // Force HTTPS for a year once a browser has seen the site over HTTPS.
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          // A baseline CSP that blocks clickjacking, <base> hijacking, plugins and
          // off-site form posts without restricting Next's own inline scripts.
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

