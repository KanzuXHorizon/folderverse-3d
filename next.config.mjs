/** @type {import('next').NextConfig} */
const nextConfig = {
  // Silence Turbopack warning while using webpack
  turbopack: {},
  // Use standalone output for Docker deployment
  output: 'standalone',

  // Disable image optimization for static files
  images: {
    unoptimized: true,
  },

  // Transpile Three.js packages
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],

  // Add CORS headers for API routes
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
        ],
      },
    ];
  },

  // Webpack config for Three.js
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'three': 'three',
    };
    return config;
  },
};

export default nextConfig;
