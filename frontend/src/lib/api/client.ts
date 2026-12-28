import type { ApiEnvelope } from '@/domain/common/types';
import { publishAppNotice } from '@/lib/app-notice';
import { clearAuth, getSessionUser } from '@/lib/auth-storage';
import { clearJournalTryDraft } from '@/lib/journalTryDraft';

/**
 * 브라우저에서는 항상 현재 페이지 origin + /api 프록시를 사용한다.
 * (모바일/LAN/ngrok에서 localhost:8080 직접 호출·CORS 403 방지)
 */
function resolveApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.APP_ORIGIN?.trim() || 'http://localhost:3000';
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const name = process.env.NODE_ENV === 'production' ? '__Host-herfree-csrf' : 'herfree-csrf';
  const prefix = `${name}=`;
  const item = document.cookie.split(';').map((value) => value.trim())
    .find((value) => value.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

function buildRequestHeaders(method: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = readCsrfCookie();
    if (csrfToken) headers['X-Herfree-CSRF'] = csrfToken;
  }

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host.includes('ngrok')) {
      headers['ngrok-skip-browser-warning'] = '1';
    }
  }

  return headers;
}

export type ApiError = Error & { status: number; code?: string | null };

export function createApiError(status: number, message: string, code?: string | null): ApiError {
  const error = new Error(message) as ApiError;
  error.name = 'ApiError';
  error.status = status;
  error.code = code;
  return error;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && error.name === 'ApiError';
}

/** 공개 인증 경로의 403 중 사용자에게 서버 문구를 그대로 보여 줄 오류 코드. 나머지 403은 개발용 문구가 섞일 수 있어 일반 안내로 바꾼다. */
const USER_FACING_AUTH_403_CODES = new Set(['SUSPENDED_ACCOUNT']);

export const AUTH_RETRY_LATER_MESSAGE = '잠시 후 다시 시도해 주세요.';

function authPathErrorMessage(status: number, serverMessage?: string, code?: string | null): string {
  if (status === 403) {
    return code && USER_FACING_AUTH_403_CODES.has(code) && serverMessage ? serverMessage : AUTH_RETRY_LATER_MESSAGE;
  }
  if (serverMessage) return serverMessage;
  if (status === 401) return '이메일 또는 비밀번호를 확인해 주세요.';
  if (status === 409) return '이미 가입된 이메일이거나 사용 중인 닉네임입니다.';
  if (status === 400) return '입력값을 확인해 주세요.';
  if (status === 429) return '로그인 시도 횟수를 초과했습니다. 30분 후 다시 시도해 주세요.';
  if (status >= 500) return '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
  return '요청을 처리하지 못했습니다.';
}

export function getErrorMessage(error: unknown): string {
  if (typeof error === 'string' && error) return error;
  if (isApiError(error)) {
    if (error.status === 0) return error.message;
    if (error.message) return error.message;
    if (error.status === 401) return '로그인이 필요합니다.';
    if (error.status === 403) return '접근 권한이 없습니다.';
    if (error.status === 404) return '요청한 내용을 찾을 수 없습니다.';
    if (error.status === 409) return error.message || '이미 처리된 요청입니다.';
    if (error.status === 429) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    if (error.status >= 500) {
      return '잠시 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
    }
    return error.message || '요청을 처리하지 못했습니다.';
  }
  if (error instanceof Error && error.message) return error.message;
  return '요청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
}

type QueryValue = string | number | boolean | undefined | null;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
};

const API_TIMEOUT_MS = 15_000;
const MULTIPART_TIMEOUT_MS = 30_000;

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(path, `${resolveApiBaseUrl()}/`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

function handleUnauthorized(): void {
  if (typeof window === 'undefined') return;

  const path = window.location.pathname;
  if (path.startsWith('/login') || path.startsWith('/signup')) return;

  const publicPath =
    path === '/' ||
    path.startsWith('/community') ||
    path.startsWith('/contents') ||
    path.startsWith('/videos') ||
    path.startsWith('/qna') ||
    path.startsWith('/check') ||
    path.startsWith('/notice') ||
    path.startsWith('/terms') ||
    path.startsWith('/privacy') ||
    path.startsWith('/consult') ||
    // 비밀번호를 잊어서 온 사람에게 로그인하라는 알림이 제목을 가리지 않게 한다.
    path.startsWith('/forgot-password') ||
    path.startsWith('/reset-password');

  const hadSession = getSessionUser() !== null;
  if (hadSession) clearJournalTryDraft();
  clearAuth();

  if (publicPath) {
    return;
  }
  // 비회원에게 개인일지는 예시 화면이다. 로그인한 적 없는 방문자에게는 알림을 띄우지 않고, 세션 만료만 알린다.
  if (path.startsWith('/journal') && !hadSession) {
    return;
  }
  // 비회원 마이페이지 첫 화면도 가입·로그인 안내 화면이라 같은 알림을 겹쳐 띄우지 않는다.
  if (path === '/mypage' && !hadSession) {
    return;
  }

  publishAppNotice(hadSession ? 'session_expired' : 'login_required');
  // staging Amplify Basic Auth 환경에서 /login 자동 이동 시 Chrome HTTP 401이 반복된다.
  // 현재 페이지에 머물고 토스트의 로그인 링크만 제공한다.
}

function shouldInvalidateSessionOn401(path: string): boolean {
  return path !== '/api/users/me/password';
}

function isPublicAuthPath(path: string): boolean {
  return (
    path.startsWith('/api/auth/signup') ||
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/oauth') ||
    path.startsWith('/api/auth/password-reset') ||
    path.startsWith('/api/auth/email/check') ||
    path.startsWith('/api/auth/nickname/check')
  );
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers = buildRequestHeaders(method);

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      credentials: 'same-origin',
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw createApiError(0, '요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.');
    }
    throw createApiError(0, '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.');
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (response.status === 401 && !isPublicAuthPath(path) && shouldInvalidateSessionOn401(path)) {
    handleUnauthorized();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  let envelope: ApiEnvelope<T> | null = null;

  if (contentType.includes('application/json')) {
    try {
      envelope = (await response.json()) as ApiEnvelope<T>;
    } catch {
      envelope = null;
    }
  }

  if (!response.ok || !envelope || envelope.success === false) {
    if (envelope?.code === 'ADMIN_MFA_REQUIRED' && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('herfree:admin-mfa-required'));
    }
    const serverMessage = envelope?.message;
    const message = isPublicAuthPath(path)
      ? authPathErrorMessage(response.status, serverMessage, envelope?.code)
      : (serverMessage ??
        (response.status === 401
          ? '인증이 필요합니다.'
          : response.status === 403
            ? '접근 권한이 없습니다.'
            : getErrorMessage(createApiError(response.status, ''))));
    throw createApiError(response.status || 500, message, envelope?.code);
  }

  return envelope.data;
}

/** multipart/form-data 업로드 — Content-Type은 브라우저가 boundary 포함해 설정 */
export async function requestMultipart<T>(path: string, formData: FormData): Promise<T> {
  const headers = buildRequestHeaders('POST');

  let response: Response;
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), MULTIPART_TIMEOUT_MS);
  try {
    response = await fetch(buildUrl(path), {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
      credentials: 'same-origin',
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw createApiError(0, '파일 전송 시간이 초과되었습니다. 네트워크를 확인하고 다시 시도해 주세요.');
    }
    throw createApiError(0, '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.');
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (response.status === 401 && shouldInvalidateSessionOn401(path)) {
    handleUnauthorized();
  }

  const contentType = response.headers.get('content-type') ?? '';
  let envelope: ApiEnvelope<T> | null = null;

  if (contentType.includes('application/json')) {
    try {
      envelope = (await response.json()) as ApiEnvelope<T>;
    } catch {
      envelope = null;
    }
  }

  if (!response.ok || !envelope || envelope.success === false) {
    const serverMessage = envelope?.message;
    if (envelope?.code === 'ADMIN_MFA_REQUIRED' && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('herfree:admin-mfa-required'));
    }
    const message =
      serverMessage ??
      (response.status === 401
        ? '인증이 필요합니다.'
        : response.status === 403
          ? '접근 권한이 없습니다.'
          : getErrorMessage(createApiError(response.status, '')));
    throw createApiError(response.status || 500, message, envelope?.code);
  }

  return envelope.data;
}
