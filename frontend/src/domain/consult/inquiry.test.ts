import { describe, expect, it } from 'vitest';
import {
  INQUIRY_CONTENT_MAX,
  composeInquiryTitle,
  filterInquiries,
  followUpFooter,
  followUpTitle,
  inquiryCategoryLabel,
  inquiryContentLimit,
  isInquiryBoard,
  isPlainInquiry,
  mergeInquiryCursors,
  parseInquiryTitle,
  validateInquiryInput,
  type BoardCursor,
  type InquiryListItem,
} from './inquiry';

describe('분류 접두어', () => {
  it('정해진 분류만 맨 앞에서 한 번 읽는다', () => {
    expect(parseInquiryTitle('[개인일지] 기록이 안 보여요')).toEqual({ category: '개인일지', title: '기록이 안 보여요' });
    expect(parseInquiryTitle('[개인일지] [기타] 둘 다')).toEqual({ category: '개인일지', title: '[기타] 둘 다' });
    expect(parseInquiryTitle('[공지] 모르는 접두어')).toEqual({ category: null, title: '[공지] 모르는 접두어' });
    expect(parseInquiryTitle('앞에 [개인일지] 있음')).toEqual({ category: null, title: '앞에 [개인일지] 있음' });
    expect(parseInquiryTitle('[개인일지] ')).toEqual({ category: null, title: '[개인일지] ' });
  });

  it('저장 형식과 읽기가 서로 맞는다', () => {
    const raw = composeInquiryTitle('글·댓글 신고', '  욕설 댓글이 있어요 ');
    expect(raw).toBe('[글·댓글 신고] 욕설 댓글이 있어요');
    expect(parseInquiryTitle(raw)).toEqual({ category: '글·댓글 신고', title: '욕설 댓글이 있어요' });
    expect(composeInquiryTitle(null, ' 예전 제목 ')).toBe('예전 제목');
  });

  it('분류 없는 예전 글은 게시판 이름으로 보여준다', () => {
    expect(inquiryCategoryLabel(null, 'INQUIRY')).toBe('운영 문의');
    expect(inquiryCategoryLabel(null, 'PRIVATE_CONSULT')).toBe('상담문의');
    expect(inquiryCategoryLabel('회원정보', 'INQUIRY')).toBe('회원정보');
  });

  it('두 문의 게시판만 문의로 본다', () => {
    expect(isInquiryBoard('PRIVATE_CONSULT')).toBe(true);
    expect(isInquiryBoard('INQUIRY')).toBe(true);
    expect(isInquiryBoard('FREE')).toBe(false);
    expect(isInquiryBoard(undefined)).toBe(false);
  });
});

describe('입력 검사', () => {
  const base = { mode: 'create' as const, category: '기타' as const, title: '제목', content: '내용' };

  it('새 문의는 분류·제목 60자·내용 1000자를 지킨다', () => {
    expect(validateInquiryInput(base)).toBeNull();
    expect(validateInquiryInput({ ...base, category: null })).toMatch('분류');
    expect(validateInquiryInput({ ...base, title: '  ' })).toMatch('제목');
    expect(validateInquiryInput({ ...base, title: '가'.repeat(61) })).toMatch('60자');
    expect(validateInquiryInput({ ...base, content: '가'.repeat(INQUIRY_CONTENT_MAX) })).toBeNull();
    expect(validateInquiryInput({ ...base, content: '가'.repeat(INQUIRY_CONTENT_MAX + 1) })).toMatch('1000자');
    expect(validateInquiryInput({ ...base, content: '😀'.repeat(INQUIRY_CONTENT_MAX) })).toBeNull();
  });

  it('추가 문의는 꼬리말까지 1000자 안에 들어오게 한다', () => {
    const limit = inquiryContentLimit(12);
    expect(limit).toBe(INQUIRY_CONTENT_MAX - Array.from(followUpFooter(12)).length);
    expect(validateInquiryInput({ ...base, followUpId: 12, content: '가'.repeat(limit) })).toBeNull();
    expect(validateInquiryInput({ ...base, followUpId: 12, content: '가'.repeat(limit + 1) })).toMatch(`${limit}자`);
  });

  it('수정은 분류 없이도 되고 예전 긴 제목을 막지 않는다(분류 포함 200자까지)', () => {
    const edit = { mode: 'edit' as const, category: null, title: '가'.repeat(150), content: '내용' };
    expect(validateInquiryInput(edit)).toBeNull();
    expect(validateInquiryInput({ ...edit, title: '가'.repeat(201) })).toMatch('200자');
    expect(validateInquiryInput({ ...edit, category: '기타', title: '가'.repeat(196) })).toMatch('200자');
  });

  it('추가 문의 제목은 60자로 자른다', () => {
    expect(followUpTitle('닉네임을 바꾸고 싶어요')).toBe('추가 문의: 닉네임을 바꾸고 싶어요');
    expect(Array.from(followUpTitle('가'.repeat(100)))).toHaveLength(60);
  });

  it('서식·이미지·1000자 초과 글은 기존 편집기로 보낸다', () => {
    expect(isPlainInquiry({ richContent: null, imageUrl: null, content: '짧은 글' })).toBe(true);
    expect(isPlainInquiry({ richContent: '{"type":"doc"}', imageUrl: null, content: '글' })).toBe(false);
    expect(isPlainInquiry({ richContent: null, imageUrl: '/img.png', content: '글' })).toBe(false);
    expect(isPlainInquiry({ richContent: null, imageUrl: null, content: '가'.repeat(1001) })).toBe(false);
  });
});

function item(id: number, minute: number, staffReplied = false): InquiryListItem {
  return { id, createdAt: new Date(Date.UTC(2026, 11, 1, 0, minute)).toISOString(), staffReplied };
}

function cursor(items: InquiryListItem[], exhausted: boolean, totalElements = items.length): BoardCursor<InquiryListItem> {
  return { items, nextPage: 1, exhausted, totalElements };
}

describe('두 게시판 목록 합치기', () => {
  it('모두 받았으면 최신순으로 전부 보여준다', () => {
    const merged = mergeInquiryCursors([cursor([item(1, 30), item(2, 10)], true), cursor([item(3, 20)], true)]);
    expect(merged.visible.map((post) => post.id)).toEqual([1, 3, 2]);
    expect(merged.complete).toBe(true);
    expect(merged.totalElements).toBe(3);
  });

  it('더 남은 게시판이 있으면 그 게시판 마지막 글보다 확실히 최신인 글만 보여준다', () => {
    const merged = mergeInquiryCursors([
      cursor([item(1, 50), item(2, 40)], false, 30),
      cursor([item(3, 45), item(4, 5)], true, 2),
    ]);
    expect(merged.visible.map((post) => post.id)).toEqual([1, 3]);
    expect(merged.complete).toBe(false);
    expect(merged.totalElements).toBe(32);
  });

  it('같은 시각 글은 다 받기 전까지 보류한다', () => {
    const merged = mergeInquiryCursors([cursor([item(1, 40), item(2, 30)], false), cursor([item(3, 30)], true)]);
    expect(merged.visible.map((post) => post.id)).toEqual([1]);
  });

  it('한쪽이 비어 있거나 페이지 사이에 중복이 있어도 안전하다', () => {
    const merged = mergeInquiryCursors([cursor([item(1, 40), item(1, 40), item(2, 30)], true), cursor([], true, 0)]);
    expect(merged.visible.map((post) => post.id)).toEqual([1, 2]);
    expect(mergeInquiryCursors([cursor([], false, 5)]).visible).toEqual([]);
  });

  it('답변대기만 거른다', () => {
    const items = [item(1, 3, true), item(2, 2, false)];
    expect(filterInquiries(items, 'pending').map((post) => post.id)).toEqual([2]);
    expect(filterInquiries(items, 'all')).toHaveLength(2);
  });
});
