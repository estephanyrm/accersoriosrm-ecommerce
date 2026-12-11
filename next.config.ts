import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Hay un package-lock.json suelto en la carpeta padre; fijamos la raíz del proyecto.
  turbopack: {
    root: path.join(__dirname),
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
};

export default nextConfig;
