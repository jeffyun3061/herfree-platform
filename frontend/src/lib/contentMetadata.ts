import type { Metadata } from 'next';
import type { Content } from '@/domain/content/types';
import { columnPlainText } from '@/domain/content/columnBody';
import { contentUrl } from '@/domain/content/share';

// 검색 로봇은 화면 스크립트를 기다리지 않으므로 공개 칼럼은 서버에서 읽어 첫 HTML에 담는다.
// 방문자의 쿠키는 보내지 않는다. 서버가 공개(ACTIVE) 글만 주고 숨긴 글은 404로 답한다.

const SITE_URL = 'https://www.herpfree.co.kr';
const PAGE_SIZE = 50;
const MAX_PAGES = 10;
const DESCRIPTION_LENGTH = 120;

/** missing = 없는 글·숨긴 글, unavailable = 서버가 잠시 답하지 않음(검색에서 빼면 안 된다) */
export type PublicContentResult =
  | { status: 'found'; content: Content }
  | { status: 'missing' }
  | { status: 'unavailable' };

export type PublicContentList = { items: Content[]; complete: boolean };

function apiOrigin(): string | null {
  try {
    const target = new URL(process.env.API_REWRITE_TARGET || (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:8080' : ''));
    if (target.username || target.password) return null;
    const isLocalHttp = target.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(target.hostname);
    return target.protocol === 'https:' || isLocalHttp ? target.origin : null;
  } catch {
    return null;
  }
}

function fetchPublic(origin: string, path: string): Promise<Response> {
  return fetch(`${origin}${path}`, {
    headers: { Accept: 'application/json' }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(3500),
  });
}

function isPublicContent(value: unknown): value is Content {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Content>;
  return Number.isSafeInteger(item.id) && typeof item.title === 'string' && item.title.trim() !== '' &&
    typeof item.content === 'string' && typeof item.category === 'string' && typeof item.createdAt === 'string' &&
    typeof item.updatedAt === 'string' && (item.imageUrl === null || typeof item.imageUrl === 'string') &&
    (item.status === undefined || item.status === 'ACTIVE');
}

export async function loadPublicContent(contentId: string): Promise<PublicContentResult> {
  if (!/^[1-9]\d*$/.test(contentId) || !Number.isSafeInteger(Number(contentId))) return { status: 'missing' };
  const origin = apiOrigin();
  if (!origin) return { status: 'unavailable' };
  try {
    const response = await fetchPublic(origin, `/api/contents/${contentId}`);
    if (response.status === 404) return { status: 'missing' };
    if (!response.ok) return { status: 'unavailable' };
    const envelope = await response.json();
    const content = envelope?.data;
    if (envelope?.success !== true || !isPublicContent(content) || content.id !== Number(contentId)) return { status: 'unavailable' };
    return { status: 'found', content };
  } catch {
    return { status: 'unavailable' };
  }
}

/** 공개 칼럼 전체. 하나라도 못 읽으면 null — 일부만 보여 주거나 사이트맵에서 글을 빠뜨리지 않는다. */
export async function loadPublicContents(): Promise<PublicContentList | null> {
  const origin = apiOrigin();
  if (!origin) return null;
  const readPage = async (page: number): Promise<{ items: Content[]; totalPages: number }> => {
    const response = await fetchPublic(origin, `/api/contents?page=${page}&size=${PAGE_SIZE}&sort=createdAt%2Cdesc`);
    if (!response.ok) throw new Error('contents unavailable');
    const envelope = await response.json();
    const items = envelope?.data?.content;
    if (envelope?.success !== true || !Array.isArray(items) || !items.every(isPublicContent)) throw new Error('contents malformed');
    return { items, totalPages: Number(envelope.data.totalPages) || 0 };
  };
  try {
    const first = await readPage(0);
    const pages = Math.min(first.totalPages, MAX_PAGES);
    const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, index) => readPage(index + 1)));
    const byId = new Map<number, Content>();
    for (const item of [first, ...rest].flatMap((page) => page.items)) if (!byId.has(item.id)) byId.set(item.id, item);
    return { items: [...byId.values()], complete: first.totalPages <= MAX_PAGES };
  } catch {
    return null;
  }
}

/** 검색 결과에는 "#12 " 같은 회차 번호를 빼고 보여 준다. 화면 제목은 그대로 둔다. */
export function searchTitle(title: string): string {
  return title.replace(/^#\d+\s+/, '').replace(/\s+/g, ' ').trim() || title;
}

function searchDescription(content: Content): string {
  const characters = Array.from(columnPlainText(content.content));
  return characters.length > DESCRIPTION_LENGTH ? `${characters.slice(0, DESCRIPTION_LENGTH - 1).join('').trimEnd()}…` : characters.join('');
}

function imageUrl(content: Content): string {
  return new URL(content.imageUrl || '/brand/logo-hfree-on-primary.png', SITE_URL).toString();
}

export function publicContentMetadata(contentId: string, result: PublicContentResult): Metadata {
  if (result.status === 'missing') return { title: '칼럼', alternates: { canonical: '/contents' }, robots: { index: false, follow: true } };
  if (result.status === 'unavailable') return { title: '칼럼', alternates: { canonical: contentUrl(Number(contentId)) } };
  const { content } = result;
  const title = searchTitle(content.title);
  const description = searchDescription(content);
  const url = contentUrl(content.id);
  const image = imageUrl(content);
  return {
    title, description, alternates: { canonical: url },
    openGraph: {
      title, description, url, siteName: '헤르프리', locale: 'ko_KR', type: 'article',
      publishedTime: content.createdAt, modifiedTime: content.updatedAt, section: content.category, images: [{ url: image, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

/** 검색엔진이 글·날짜·글쓴이를 알아보는 구조화 데이터. '<'를 바꿔 본문이 태그로 읽히지 않게 한다. */
export function contentJsonLd(content: Content): string {
  const url = contentUrl(content.id);
  const publisher = { '@type': 'Organization', name: '헤르프리', url: SITE_URL };
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Article', headline: searchTitle(content.title), description: searchDescription(content),
    image: [imageUrl(content)], datePublished: content.createdAt, dateModified: content.updatedAt, articleSection: content.category,
    inLanguage: 'ko-KR', mainEntityOfPage: url, author: publisher, publisher,
  }).replace(/</g, '\\u003c');
}
