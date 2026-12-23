import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const publishAppNotice = vi.fn();
let sessionUser: unknown = null;

vi.mock('@/lib/app-notice', () => ({ publishAppNotice: (...args: unknown[]) => publishAppNotice(...args) }));
vi.mock('@/lib/auth-storage', () => ({
  getSessionUser: () => sessionUser,
  clearAuth: () => {
    sessionUser = null;
  },
}));

async function unauthorizedOn(path: string) {
  window.history.pushState({}, '', path);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ message: 'unauthorized' }), { status: 401 })));
  const { request } = await import('@/lib/api/client');
  await request('/api/users/me').catch(() => undefined);
}

describe('401 notice on guest landing pages', () => {
  beforeEach(() => {
    publishAppNotice.mockReset();
    sessionUser = null;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stays quiet for a visitor who never signed in', async () => {
    await unauthorizedOn('/journal');
    expect(publishAppNotice).not.toHaveBeenCalled();
  });

  it('still tells a member that the session expired', async () => {
    sessionUser = { id: 1 };
    await unauthorizedOn('/journal');
    expect(publishAppNotice).toHaveBeenCalledWith('session_expired');
  });

  it('stays quiet on the guest mypage home but not on its sub pages', async () => {
    await unauthorizedOn('/mypage');
    expect(publishAppNotice).not.toHaveBeenCalled();
    await unauthorizedOn('/mypage/bookmarks');
    expect(publishAppNotice).toHaveBeenCalledWith('login_required');
  });

  it('still tells a member on mypage that the session expired', async () => {
    sessionUser = { id: 1 };
    await unauthorizedOn('/mypage');
    expect(publishAppNotice).toHaveBeenCalledWith('session_expired');
  });

  it('keeps asking guests to log in on other member pages', async () => {
    await unauthorizedOn('/record');
    expect(publishAppNotice).toHaveBeenCalledWith('login_required');
  });
});

describe('public auth error messages', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function errorFor(path: string, status: number, body: unknown): Promise<Error & { code?: string }> {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })));
    const { request } = await import('@/lib/api/client');
    const result: unknown = await request(path, { method: 'POST', body: {} }).catch((error: unknown) => error);
    return result as Error & { code?: string };
  }

  it('hides developer 403 text from users', async () => {
    const error = await errorFor('/api/auth/login', 403, { success: false, message: 'Invalid CSRF token.' });
    expect(error.message).toBe('잠시 후 다시 시도해 주세요.');
    const withoutMessage = await errorFor('/api/auth/signup', 403, {});
    expect(withoutMessage.message).toBe('잠시 후 다시 시도해 주세요.');
    const check = await errorFor('/api/auth/email/check?email=a', 403, {});
    expect(check.message).toBe('잠시 후 다시 시도해 주세요.');
  });

  it('keeps the suspended account message', async () => {
    const error = await errorFor('/api/auth/login', 403, {
      success: false,
      code: 'SUSPENDED_ACCOUNT',
      message: '정지된 계정입니다. 운영자에게 문의하세요.',
    });
    expect(error.message).toBe('정지된 계정입니다. 운영자에게 문의하세요.');
  });

  it('keeps other server messages on auth paths', async () => {
    const error = await errorFor('/api/auth/login', 401, { success: false, message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
    expect(error.message).toBe('이메일 또는 비밀번호가 올바르지 않습니다.');
  });

  it('does not mention Wi-Fi or server processes when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    const { request } = await import('@/lib/api/client');
    const error = (await request('/api/auth/login', { method: 'POST', body: {} }).catch((e: unknown) => e)) as Error;
    expect(error.message).toBe('서버에 연결하지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.');
  });
});
