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
