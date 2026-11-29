import type { MetadataRoute } from 'next';
import { SITE_NAME, SITE_DESC } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Daily K-pop Quiz`,
    short_name: SITE_NAME,
    description: SITE_DESC,
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f4ef',
    theme_color: '#111111',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
