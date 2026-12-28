import { cache } from 'react';
import type { Metadata } from 'next';
import ContentDetailContainer from '@/features/contents/ContentDetailContainer';
import { contentJsonLd, loadPublicContent, publicContentMetadata } from '@/lib/contentMetadata';

// 한 요청 안에서 제목(metadata)과 본문이 같은 결과를 나눠 쓴다.
const getPublicContent = cache(loadPublicContent);

type PageProps = { params: Promise<{ contentId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { contentId } = await params;
  return publicContentMetadata(contentId, await getPublicContent(contentId));
}

export default async function ContentDetailPage({ params }: PageProps) {
  const { contentId } = await params;
  const result = await getPublicContent(contentId);
  const content = result.status === 'found' ? result.content : null;
  return (
    <>
      {content ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: contentJsonLd(content) }} /> : null}
      {/* Suspense로 감싸면 긴 글은 본문이 뒤늦게 붙어 로봇이 놓칠 수 있다. 요청마다 그리는 화면이라 필요 없다. */}
      <ContentDetailContainer key={contentId} initialContent={content} />
    </>
  );
}
