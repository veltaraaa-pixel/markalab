import type { NextConfig } from 'next';

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

const nextConfig: NextConfig = {
  // v1.2 · Vacío = sitio en la raíz de su dominio. '/maison-noir' = servido en www.markalab.com.mx/maison-noir.
  ...(basePath ? { basePath } : {}),
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }] },
  poweredByHeader: false,
};

export default nextConfig;
