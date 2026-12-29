import { describe, expect, it } from 'vitest';
import { noticeHref } from './noticeHref';

describe('noticeHref', () => {
  it('opens the picture guide for the app guide notice', () => {
    expect(noticeHref({ id: 44, boardType: 'NOTICE', title: '헤르프리를 앱처럼 쓰는 법 ' })).toBe('/notice/app');
  });
  it('opens other notices, and member posts with the same title, as posts', () => {
    expect(noticeHref({ id: 5, boardType: 'NOTICE', title: '이용수칙' })).toBe('/community/posts/5');
    expect(noticeHref({ id: 6, boardType: 'FREE', title: '헤르프리를 앱처럼 쓰는 법' })).toBe('/community/posts/6');
  });
});
