/**
 * 영상 목록·관련 영상 계산. 입력은 서버 순서(추천 → 관리자 정렬 → 최신) 그대로의 공개 영상 전체다.
 * 주제(topic)·고정(isPinned)은 서버에 칸이 생기기 전까지 비어 있고, 그동안은 관련 화면 요소가 숨는다.
 */
import type { Video } from '@/domain/video/types';

export const VIDEO_TOPICS = ['EARLY_DIAGNOSIS', 'RELATIONSHIP', 'NUTRITION_RELAPSE', 'RECOVERY'] as const;
export type VideoTopic = (typeof VIDEO_TOPICS)[number];

export const VIDEO_TOPIC_LABELS: Record<VideoTopic, string> = {
  EARLY_DIAGNOSIS: '확진 초기',
  RELATIONSHIP: '연애·결혼',
  NUTRITION_RELAPSE: '영양·재발',
  RECOVERY: '완치 소식',
};

/** 영상 주제 → FAQ 분류(/qna?category=) */
export const VIDEO_TOPIC_FAQ_CATEGORY: Record<VideoTopic, string> = {
  EARLY_DIAGNOSIS: '확진초기',
  RELATIONSHIP: '연애고지',
  NUTRITION_RELAPSE: '재발관리',
  RECOVERY: '기초정보',
};

export function normalizeVideoTopic(value: unknown): VideoTopic | null {
  return typeof value === 'string' && (VIDEO_TOPICS as readonly string[]).includes(value) ? (value as VideoTopic) : null;
}

export function isPinnedVideo(video: Video): boolean {
  return video.isPinned === true;
}

export type VideoTopicChip = { topic: VideoTopic; count: number | null };

/** 주제가 붙은 영상이 하나도 없으면 빈 배열(칩 줄 자체를 숨김). */
export function buildTopicChips(all: Video[], complete: boolean): VideoTopicChip[] {
  const counts = new Map<VideoTopic, number>();
  for (const video of all) {
    const topic = normalizeVideoTopic(video.topic);
    if (topic) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  // 다 못 읽었으면 안 읽은 구간에 주제가 있을 수 있어 모두 개수 없이 보인다.
  if (!complete) return VIDEO_TOPICS.map((topic) => ({ topic, count: null }));
  if (counts.size === 0) return [];
  return VIDEO_TOPICS.filter((topic) => counts.has(topic)).map((topic) => ({ topic, count: counts.get(topic) ?? 0 }));
}

export type VideoListView = { pinned: Video | null; featured: Video | null; rest: Video[] };

export function buildVideoList(all: Video[], topic: VideoTopic | null): VideoListView {
  const inTab = topic ? all.filter((video) => normalizeVideoTopic(video.topic) === topic) : all;
  // 고정 카드는 전체 탭에서 첫 번째 고정 영상 하나. 추천은 그 영상을 뺀 첫 추천, 나머지는 서버 순서 그대로.
  const pinned = topic ? null : (inTab.find(isPinnedVideo) ?? null);
  const featured = inTab.find((video) => video.isFeatured && video !== pinned) ?? null;
  const rest = inTab.filter((video) => video !== pinned && video !== featured);
  return { pinned, featured, rest };
}

export type RelatedVideos = { sameTopic: boolean; items: Video[] };

/** 같은 주제 최대 3개(모자라면 그만큼). 주제가 없으면 서버 순서에서 지금 영상 다음부터 돌아가며 3개. */
export function findRelatedVideos(all: Video[], current: Video, limit = 3): RelatedVideos {
  const topic = normalizeVideoTopic(current.topic);
  const others = all.filter((video) => video.id !== current.id);
  if (topic) {
    return { sameTopic: true, items: others.filter((video) => normalizeVideoTopic(video.topic) === topic).slice(0, limit) };
  }
  const index = all.findIndex((video) => video.id === current.id);
  const rotated = index < 0 ? others : [...all.slice(index + 1), ...all.slice(0, index)];
  return { sameTopic: false, items: rotated.slice(0, limit) };
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** 설명이 비었거나 제목과 같으면 설명을 숨긴다. */
export function shouldShowDescription(video: Video): boolean {
  if (!video.description) return false;
  const description = normalizeText(video.description);
  return description !== '' && description !== normalizeText(video.title);
}
