import { describe, expect, it } from 'vitest';
import type { Video } from '@/domain/video/types';
import {
  buildTopicChips,
  buildVideoList,
  findRelatedVideos,
  normalizeVideoTopic,
  shouldShowDescription,
} from '@/domain/video/videoList';

function video(id: number, patch: Partial<Video> = {}): Video {
  return {
    id, title: `영상 ${id}`, youtubeUrl: `https://youtu.be/v${id}`, youtubeVideoId: `v${id}`, thumbnailUrl: null,
    description: null, relatedBoardId: null, isVisible: true, sortOrder: 0, isFeatured: false, createdAt: '2026-10-01T00:00:00Z',
    ...patch,
  };
}

// 서버 순서: 추천 먼저
const withTopics = [
  video(5, { isFeatured: true, topic: 'NUTRITION_RELAPSE' }),
  video(1, { isPinned: true, topic: 'EARLY_DIAGNOSIS' }),
  video(2, { topic: 'RELATIONSHIP' }),
  video(3, { topic: 'EARLY_DIAGNOSIS' }),
  video(4, { topic: 'EARLY_DIAGNOSIS', isPinned: true }),
  video(6, { topic: 'NUTRITION_RELAPSE' }),
];
const plain = [video(9, { isFeatured: true }), video(8), video(7), video(6)];

describe('normalizeVideoTopic', () => {
  it('accepts only known codes', () => {
    expect(normalizeVideoTopic('RECOVERY')).toBe('RECOVERY');
    expect(normalizeVideoTopic('확진 초기')).toBeNull();
    expect(normalizeVideoTopic(undefined)).toBeNull();
    expect(normalizeVideoTopic(3)).toBeNull();
  });
});

describe('buildTopicChips', () => {
  it('is empty while the server sends no topics', () => {
    expect(buildTopicChips(plain, true)).toEqual([]);
  });

  it('counts topics in fixed order and hides empty ones', () => {
    expect(buildTopicChips(withTopics, true)).toEqual([
      { topic: 'EARLY_DIAGNOSIS', count: 3 },
      { topic: 'RELATIONSHIP', count: 1 },
      { topic: 'NUTRITION_RELAPSE', count: 2 },
    ]);
  });

  it('shows every topic without counts when the list is incomplete, even if the loaded part has none', () => {
    expect(buildTopicChips(plain, false)).toHaveLength(4);
    expect(buildTopicChips(withTopics, false)).toHaveLength(4);
    expect(buildTopicChips(withTopics, false).every((chip) => chip.count === null)).toBe(true);
  });
});

describe('buildVideoList', () => {
  it('pins the first pinned video, features the first featured one and keeps server order for the rest', () => {
    const view = buildVideoList(withTopics, null);
    expect(view.pinned?.id).toBe(1);
    expect(view.featured?.id).toBe(5);
    expect(view.rest.map((item) => item.id)).toEqual([2, 3, 4, 6]);
  });

  it('shows no big card when nothing is featured', () => {
    const view = buildVideoList([video(1), video(2)], null);
    expect(view.featured).toBeNull();
    expect(view.rest).toHaveLength(2);
  });

  it('filters by topic without a pinned card', () => {
    const view = buildVideoList(withTopics, 'EARLY_DIAGNOSIS');
    expect(view.pinned).toBeNull();
    expect(view.featured).toBeNull();
    expect(view.rest.map((item) => item.id)).toEqual([1, 3, 4]);
    expect(buildVideoList(withTopics, 'NUTRITION_RELAPSE').featured?.id).toBe(5);
  });

  it('features the next featured video when the pinned one is also featured', () => {
    const view = buildVideoList([video(1, { isPinned: true, isFeatured: true }), video(2, { isPinned: true, isFeatured: true }), video(3, { isFeatured: true })], null);
    expect(view.pinned?.id).toBe(1);
    expect(view.featured?.id).toBe(2);
    expect(view.rest.map((item) => item.id)).toEqual([3]);
  });

  it('ignores isPinned values that are not exactly true', () => {
    expect(buildVideoList([video(1, { isPinned: 'true' })], null).pinned).toBeNull();
  });
});

describe('findRelatedVideos', () => {
  it('lists up to three other videos of the same topic', () => {
    const related = findRelatedVideos(withTopics, withTopics[1]);
    expect(related.sameTopic).toBe(true);
    expect(related.items.map((item) => item.id)).toEqual([3, 4]);
  });

  it('rotates through server order when there is no topic', () => {
    expect(findRelatedVideos(plain, plain[2]).items.map((item) => item.id)).toEqual([6, 9, 8]);
    expect(findRelatedVideos(plain.slice(0, 2), plain[0]).items.map((item) => item.id)).toEqual([8]);
  });
});

describe('shouldShowDescription', () => {
  it('hides empty descriptions and ones that repeat the title', () => {
    expect(shouldShowDescription(video(1))).toBe(false);
    expect(shouldShowDescription(video(1, { description: '  영상\n 1 ' }))).toBe(false);
    expect(shouldShowDescription(video(1, { description: '다른 설명' }))).toBe(true);
  });
});
