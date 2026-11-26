import type { MetadataRoute } from 'next';
import { PLATFORM_NAME } from '@/lib/constants';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${PLATFORM_NAME} — University of Ghana Discovery`,
    short_name: PLATFORM_NAME,
    description:
      'Discover student meals, thrift fashion, electronics, and campus services in University of Ghana halls.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAFA',
    theme_color: '#001F3F',
    icons: [
      {
        src: '/icon',
        sizes: '192x192',
        type: 'image/png',
      },
    ],
  };
}
