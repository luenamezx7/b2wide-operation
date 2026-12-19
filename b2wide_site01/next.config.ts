import type { NextConfig } from 'next';

const isDevelopment = process.env.NODE_ENV === 'development';

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  ...(isDevelopment ? [] : [{ key: 'X-Frame-Options', value: 'DENY' }]),
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), fullscreen=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

// CSP estrita para assets (mais restritiva)
const STATIC_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  ...(isDevelopment ? [] : ["frame-ancestors 'none'"]),
].join('; ');

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_MOTION_BUILD: process.env.VERCEL_URL || process.env.VERCEL_GIT_COMMIT_SHA || 'local' },
  turbopack: { root: process.cwd() },
  images: { formats: ['image/avif', 'image/webp'], qualities: [75, 90] },
  poweredByHeader: false,
  typescript: { ignoreBuildErrors: false },
  experimental: { optimizePackageImports: ['lucide-react', 'motion/react'] },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.b2wide.com.br' }],
        destination: 'https://b2wide.com.br/:path*',
        permanent: true,
      },
      { source: '/entrar', destination: '/portal/acesso', permanent: true },
      { source: '/criacao-de-sites', destination: '/#services', permanent: true },
      { source: '/placa-nfc', destination: '/#showcase', permanent: true },
      { source: '/cardapio-digital', destination: '/#services', permanent: true },
      { source: '/landing-pages', destination: '/#services', permanent: true },
      { source: '/favicon.ico', destination: '/favicon.png', permanent: true },
      { source: '/mascote-lobo-roxo.svg', destination: '/mascote-tigre-albino.svg', permanent: true },
      { source: '/login', destination: '/portal/acesso', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          ...SECURITY_HEADERS,
          // A CSP das páginas é gerada com nonce em src/proxy.ts.
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [...SECURITY_HEADERS, { key: 'Content-Security-Policy', value: STATIC_CSP }],
      },
      {
        source: '/.well-known/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
      },
      {
        // Fontes e assets de marca não mudam sem troca de nome: cache longo imutável.
        source: '/:path*\\.(svg|png|jpe?g|webp|avif|mp4|webm|otf|ttf|woff2?)$',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // The search favicon keeps the same URL across brand updates.
        source: '/favicon.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
      },
    ];
  },
};

export default nextConfig;
