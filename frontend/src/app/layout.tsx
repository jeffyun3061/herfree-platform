import type { Metadata, Viewport } from 'next';
import { Providers } from '@/app/providers';
import './globals.css';
import { HOME_SHARE_IMAGE } from '@/domain/site/shareImage';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.herpfree.co.kr'),
  title: {
    default: '헤르프리 | 건강일지',
    template: '%s | 헤르프리',
  },
  description: '익명 커뮤니티와 검증된 건강 정보로 헤르페스 이후의 일상을 함께 돌보는 공간입니다.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: 'https://www.herpfree.co.kr/',
    siteName: '헤르프리',
    title: '헤르프리 | 건강일지',
    description: '익명 커뮤니티와 검증된 건강 정보로 헤르페스 이후의 일상을 함께 돌보는 공간입니다.',
    images: [HOME_SHARE_IMAGE],
  },
  twitter: { card: 'summary_large_image', images: [HOME_SHARE_IMAGE.url] },
  // 홈 화면에 추가했을 때 아이콘 아래에 보이는 이름과 앱처럼 열리는 설정.
  appleWebApp: { capable: true, title: '헤르프리', statusBarStyle: 'default' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    other: {
      'naver-site-verification': '2db0c61b88891e920236627065e55dbd5533af49',
    },
  },
};

// Allow env(safe-area-inset-*) to report the real notch and home-indicator
// insets on iOS instead of falling back to zero.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
