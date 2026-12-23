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

describe('401 notice on the journal page', () => {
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

  it('keeps asking guests to log in on other member pages', async () => {
    await unauthorizedOn('/mypage');
    expect(publishAppNotice).toHaveBeenCalledWith('login_required');
  });
});
