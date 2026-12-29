import type { Metadata } from 'next';
import { AppGuide } from '@/components/guide/AppGuide';
import { APP_GUIDE_PATH, APP_GUIDE_TITLE } from '@/domain/guide/appGuide';

export const metadata: Metadata = {
  title: APP_GUIDE_TITLE,
  description: '휴대폰 홈 화면에 헤르프리 아이콘을 만드는 법을 그림으로 알려드려요.',
  alternates: { canonical: APP_GUIDE_PATH },
};

export default function AppGuidePage() {
  return <AppGuide />;
}
