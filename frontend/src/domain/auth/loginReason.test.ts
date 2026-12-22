import { describe, expect, it } from 'vitest';
import { authHrefWithFrom, loginReasonFor, loginStatusNotice } from '@/domain/auth/loginReason';

describe('loginReasonFor', () => {
  it('shows nothing without a meaningful origin', () => {
    expect(loginReasonFor(null)).toBeNull();
    expect(loginReasonFor('')).toBeNull();
    expect(loginReasonFor('/')).toBeNull();
    expect(loginReasonFor('/admin')).toBeNull();
    expect(loginReasonFor('/admin/users')).toBeNull();
  });

  it('rejects unsafe or auth origins', () => {
    expect(loginReasonFor('https://evil.example/journal')).toBeNull();
    expect(loginReasonFor('//evil.example/journal')).toBeNull();
    expect(loginReasonFor('/signup?from=/journal')).toBeNull();
  });

  it('classifies by pathname and ignores query and hash', () => {
    expect(loginReasonFor('/journal?tab=records')).toContain('개인일지는 로그인 후');
    expect(loginReasonFor('/record?date=2026-12-01&type=relapse')).toContain('개인일지는 로그인 후');
    expect(loginReasonFor('/community/write?boardId=7')).toContain('글쓰기는');
    expect(loginReasonFor('/consult/write')).toContain('상담문의는');
    expect(loginReasonFor('/mypage/consent')).toContain('마이페이지는');
  });

  it('never promises access to a post', () => {
    const text = loginReasonFor('/community/posts/12#comments');
    expect(text).toContain('공개 범위에 따라 열람이 제한될 수 있어요');
    expect(loginReasonFor('/community')).toBe('로그인하면 커뮤니티로 돌아가요.');
  });

  it('checks path boundaries', () => {
    expect(loginReasonFor('/journalx')).toBe('로그인하면 보던 화면으로 바로 돌아가요.');
    expect(loginReasonFor('/community/writer')).toBe('로그인하면 커뮤니티로 돌아가요.');
    expect(loginReasonFor('/qna')).toBe('로그인하면 보던 화면으로 바로 돌아가요.');
  });
});

describe('loginStatusNotice', () => {
  it('maps known reasons only', () => {
    expect(loginStatusNotice('signup_done')).toBe('가입이 완료됐어요. 로그인해 주세요.');
    expect(loginStatusNotice('signup_done_wait')).toContain('잠시 후');
    expect(loginStatusNotice('session_expired')).toContain('만료');
    expect(loginStatusNotice('other')).toBeNull();
    expect(loginStatusNotice(null)).toBeNull();
  });
});

describe('authHrefWithFrom', () => {
  it('keeps a safe origin including query and hash', () => {
    expect(authHrefWithFrom('/signup', '/journal?tab=records#top')).toBe('/signup?from=%2Fjournal%3Ftab%3Drecords%23top');
  });

  it('keeps the home origin so the default return path does not change', () => {
    expect(authHrefWithFrom('/signup', '/')).toBe('/signup?from=%2F');
  });

  it('drops missing and unsafe origins', () => {
    expect(authHrefWithFrom('/login', null)).toBe('/login');
    expect(authHrefWithFrom('/login', 'https://evil.example')).toBe('/login');
    expect(authHrefWithFrom('/login', '/login?from=/journal')).toBe('/login');
  });
});
