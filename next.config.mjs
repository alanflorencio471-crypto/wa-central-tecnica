/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/manual/api/:path*',
          destination: '/api/:path*',
        },
      ],
    };
  },
  async redirects() {
    return [
      {
        source: '/manual',
        has: [{ type: 'host', value: '(?:www\\.)?waarcondicionado\\.com\\.br' }],
        destination: 'https://www.sfsolution.com.br/dashboard',
        permanent: false,
      },
      {
        source: '/manual/:path*',
        has: [{ type: 'host', value: '(?:www\\.)?waarcondicionado\\.com\\.br' }],
        destination: 'https://www.sfsolution.com.br/:path*',
        permanent: true,
      },
      {
        source: '/manual',
        destination: '/dashboard',
        permanent: false,
      },
      {
        source: '/manual/:path*',
        destination: '/:path*',
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse'],
  },
};

export default nextConfig;
