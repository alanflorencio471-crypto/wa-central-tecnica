/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/manual',
  async redirects() {
    return [
      {
        source: '/',
        basePath: false,
        destination: '/manual/dashboard',
        permanent: false,
      },
      {
        source: '/login',
        basePath: false,
        destination: '/manual/login',
        permanent: false,
      },
      {
        source: '/dashboard',
        basePath: false,
        destination: '/manual/dashboard',
        permanent: false,
      },
      {
        source: '/orcamentos',
        basePath: false,
        destination: '/manual/orcamentos',
        permanent: false,
      },
      {
        source: '/ordens-servico',
        basePath: false,
        destination: '/manual/ordens-servico',
        permanent: false,
      },
      {
        source: '/estoque',
        basePath: false,
        destination: '/manual/estoque',
        permanent: false,
      },
      {
        source: '/proposta',
        basePath: false,
        destination: '/manual/proposta',
        permanent: false,
      },
      {
        source: '/acompanhar',
        basePath: false,
        destination: '/manual/acompanhar',
        permanent: false,
      },
      {
        source: '/simulador',
        basePath: false,
        destination: '/manual/simulador',
        permanent: false,
      },
      {
        source: '/apresentacao',
        basePath: false,
        destination: '/manual/apresentacao',
        permanent: false,
      },
      {
        source: '/contratos',
        basePath: false,
        destination: '/manual/contratos',
        permanent: false,
      },
      {
        source: '/contratos/documento',
        basePath: false,
        destination: '/manual/contratos/documento',
        permanent: false,
      },
      {
        source: '/solicitar',
        basePath: false,
        destination: '/manual/solicitar',
        permanent: false,
      },
      {
        source: '/campo',
        basePath: false,
        destination: '/manual/campo',
        permanent: false,
      },
      {
        source: '/evolucao',
        basePath: false,
        destination: '/manual/evolucao',
        permanent: false,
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
