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
    theme_color: '#0F7A5A',
    // The Split Pin app icon. The maskable one is full-bleed, so Android can
    // crop it to a circle or squircle without cutting into the mark.
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/brand/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
