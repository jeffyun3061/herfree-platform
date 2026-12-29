import { HOME_SHARE_IMAGE } from '@/domain/site/shareImage';
import type { Metadata } from 'next';
import ContentListContainer from '@/features/contents/ContentListContainer';
import { loadPublicContents } from '@/lib/contentMetadata';

const title = '칼럼';
const description = '헤르페스와 함께 지내는 13년 차 당사자가 쓰는 칼럼입니다. 재발과 생활 관리, 영양, 마음 이야기를 연구 자료와 함께 전합니다.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/contents' },
  openGraph: { title: '헤르프리 칼럼', description, url: '/contents', siteName: '헤르프리', locale: 'ko_KR', type: 'website', images: [HOME_SHARE_IMAGE] },
};

// 새 칼럼이 바로 보이도록 빌드 때가 아니라 요청할 때 읽는다.
export const dynamic = 'force-dynamic';

export default async function ContentsPage() {
  return <ContentListContainer initialAll={await loadPublicContents()} />;
}
