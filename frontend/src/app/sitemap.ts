import type { MetadataRoute } from 'next';
import { contentUrl } from '@/domain/content/share';
import { loadPublicContents } from '@/lib/contentMetadata';

const siteUrl = 'https://www.herpfree.co.kr';

const publicRoutes = [
  '/',
  '/check',
  '/community',
  '/contents',
  '/consult',
  '/notice',
  '/notice/app',
  '/privacy',
  '/qna',
  '/terms',
  '/videos',
] as const;

// 새 칼럼이 바로 담기도록 요청할 때 읽는다. 칼럼을 못 읽으면 고정 주소만 내보낸다.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const columns = await loadPublicContents();
  const routes: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === '/' ? 'daily' : 'weekly',
    priority: route === '/' ? 1 : 0.6,
  }));
  const columnEntries: MetadataRoute.Sitemap = (columns?.items ?? []).map((column) => ({
    url: contentUrl(column.id),
    lastModified: column.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));
  return [...routes, ...columnEntries];
}
