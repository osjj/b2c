import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: projectRoot,
  },
  // Keep internal locale rewrites on the listening origin, including IPv4 loopback.
  // Otherwise Next can turn 127.0.0.1 into localhost and re-enter the /en redirect.
  skipProxyUrlNormalize: true,
  serverExternalPackages: ['playwright', 'sharp'],
  async redirects() {
    return [
      {
        source: '/solutions/ppe-safety-equipment-for-construction-sites',
        destination: '/solutions/construction-site-ppe-solution',
        permanent: true,
      },
      {
        source: '/:locale(fr|es)/solutions/ppe-safety-equipment-for-construction-sites',
        destination: '/:locale/solutions/construction-site-ppe-solution',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // The downloads directory bypasses locale routing but also contains this HTML page.
    return [{
      source: '/downloads/construction-ppe-rfq-template',
      destination: '/en/downloads/construction-ppe-rfq-template',
    }];
  },
  async headers() {
    const devAdminCacheResetHeaders =
      process.env.NODE_ENV === 'development'
        ? [
            {
              source: '/admin/:path*',
              headers: [
                {
                  key: 'Clear-Site-Data',
                  value: '"cache"',
                },
              ],
            },
          ]
        : [];
    const staticAssetHeaders =
      process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : [];

    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
      ...devAdminCacheResetHeaders,
      ...staticAssetHeaders,
      {
        source: '/downloads/9009v-module-b-certificate-annex.png',
        headers: [
          { key: 'Content-Disposition', value: 'attachment; filename="9009v-module-b-certificate-annex.png"' },
        ],
      },
    ];
  },
  images: {
    qualities: [60, 75, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.laifappe.com',
      },
      {
        protocol: 'https',
        hostname: 'placeholder.com',
      },
      {
        protocol: 'https',
        hostname: '*.aitohumanize.com',
      },
      {
        protocol: 'https',
        hostname: '*.1688.com',
      },
      {
        protocol: 'https',
        hostname: '*.alicdn.com',
      },
      {
        protocol: 'https',
        hostname: 'cbu01.alicdn.com',
      },
    ],
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
