import type { MetadataRoute } from 'next';

/** 홈 화면에 추가하면 주소창 없이 앱처럼 열리게 한다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: '헤르프리',
    short_name: '헤르프리',
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FAF7F0',
    theme_color: '#FAF7F0',
    icons: [
      { src: '/icons/app-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/app-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
