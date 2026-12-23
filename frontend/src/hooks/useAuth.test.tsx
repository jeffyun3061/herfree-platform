import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, SIGNUP_LOGIN_FAILED, useAuth } from '@/hooks/useAuth';
import * as usersApi from '@/lib/api/users';
import * as authApi from '@/lib/api/auth';

vi.mock('@/lib/api/users', () => ({
  fetchMe: vi.fn(),
  withdraw: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
}));

vi.mock('@/lib/api/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  completeOAuthProfile: vi.fn(),
}));

function AuthStateProbe() {
  const { isReady, isLoggedIn, user } = useAuth();
  return (
    <output>
      {isReady ? 'ready' : 'checking'}:{isLoggedIn ? 'member' : 'guest'}:{user?.nickname ?? '-'}
    </output>
  );
}

describe('AuthProvider session restoration', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('does not trust a cached user while the HttpOnly session is unverified', async () => {
    let resolveMe: ((value: {
      id: number;
      nickname: string;
      profileImageUrl: null;
      role: 'USER';
    }) => void) | undefined;
    vi.mocked(usersApi.fetchMe).mockReturnValue(new Promise((resolve) => {
      resolveMe = resolve;
    }));
    window.sessionStorage.setItem('sessionUser', JSON.stringify({
      userId: 1,
      nickname: 'stale-user',
      role: 'USER',
    }));

    render(<AuthProvider><AuthStateProbe /></AuthProvider>);

    await waitFor(() => expect(usersApi.fetchMe).toHaveBeenCalledOnce());
    expect(screen.getByText('checking:guest:-')).toBeInTheDocument();

    resolveMe?.({
      id: 2,
      nickname: 'verified-user',
      profileImageUrl: null,
      role: 'USER',
    });
    await waitFor(() => {
      expect(screen.getByText('ready:member:verified-user')).toBeInTheDocument();
    });
  });

  it('finishes as a guest and clears stale state when server validation fails', async () => {
    const unauthorized = Object.assign(new Error('Unauthorized'), {
      name: 'ApiError',
      status: 401,
    });
    vi.mocked(usersApi.fetchMe).mockRejectedValue(unauthorized);
    window.sessionStorage.setItem('sessionUser', JSON.stringify({
      userId: 1,
      nickname: 'stale-user',
      role: 'USER',
    }));

    render(<AuthProvider><AuthStateProbe /></AuthProvider>);

    await waitFor(() => {
      expect(screen.getByText('ready:guest:-')).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem('sessionUser')).toBeNull();
  });
});

describe('AuthProvider signup', () => {
  const input = {
    email: 'new@example.com',
    password: 'Herfree-Test!1',
    nickname: '새별명',
    agreeTerms: true,
    agreePrivacy: true,
    agreeAge: true,
    agreeMarketing: false,
    agreeSensitive: false,
    agreeHealthStatistics: false,
  };

  beforeEach(() => {
    window.sessionStorage.clear();
    vi.clearAllMocks();
    vi.mocked(usersApi.fetchMe).mockRejectedValue(Object.assign(new Error('Unauthorized'), { name: 'ApiError', status: 401 }));
  });

  async function renderAuth() {
    const hook = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(hook.result.current.isReady).toBe(true));
    return hook;
  }

  it('marks a login failure after a successful signup so the user is not asked to sign up again', async () => {
    vi.mocked(authApi.signup).mockResolvedValue(undefined);
    vi.mocked(authApi.login).mockRejectedValue(
      Object.assign(new Error('too many'), { name: 'ApiError', status: 429, code: 'LOGIN_LOCKED' }),
    );
    const { result } = await renderAuth();
    let caught: unknown;
    await act(async () => {
      caught = await result.current.signup(input).catch((error: unknown) => error);
    });
    expect(caught).toMatchObject({ name: 'ApiError', status: 429, code: SIGNUP_LOGIN_FAILED, message: 'too many' });
  });

  it('keeps signup request failures as they are', async () => {
    const conflict = Object.assign(new Error('이미 가입된 이메일입니다.'), { name: 'ApiError', status: 409 });
    vi.mocked(authApi.signup).mockRejectedValue(conflict);
    const { result } = await renderAuth();
    let caught: unknown;
    await act(async () => {
      caught = await result.current.signup(input).catch((error: unknown) => error);
    });
    expect(caught).toBe(conflict);
    expect(authApi.login).not.toHaveBeenCalled();
  });
});
