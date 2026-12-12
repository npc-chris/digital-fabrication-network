const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: path.resolve(__dirname, '..'),
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: '**.strapiapp.com',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '**.onrender.com',
      },
      {
        protocol: 'https',
        hostname: '**.run.app',
      },
      {
        protocol: 'https',
        hostname: '**.hf.space',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL: (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, ''),
  },
  async rewrites() {
    const backendUrl =
      (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '') || 'http://localhost:4000';
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/coming-soon-2',
        destination: '/coming-soon',
        permanent: true,
      },
      {
        source: '/sign-in',
        destination: '/coming-soon',
        permanent: false,
      },
      {
        source: '/sign-up',
        destination: '/coming-soon',
        permanent: false,
      },
      {
        source: '/auth/register',
        destination: '/coming-soon',
        permanent: false,
      },
    ];
  },
}


module.exports = nextConfig

