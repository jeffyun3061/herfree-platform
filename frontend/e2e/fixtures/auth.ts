import type { Page } from '@playwright/test';

export type SentRequest = { method: string; path: string; body: Record<string, unknown> | null };

type Availability = boolean | 'fail';

export type AuthMockOptions = {
  /** 이메일 확인 결과(값별로 다르게 하려면 함수) */
  email?: Availability | ((email: string) => Availability);
  nickname?: Availability | ((nickname: string) => Availability);
  /** 가입 요청 응답 */
  signup?: { status: number; message?: string; code?: string };
  /** 로그인 요청 응답(가입 뒤 자동 로그인 포함) */
  login?: { status: number; message?: string; code?: string };
  completeProfile?: { status: number; message?: string };
  /** 로그인 상태로 시작(개인일지 동의 등) */
  member?: boolean;
  healthData?: { agreed: boolean; failUpdate?: boolean; failRefetch?: boolean };
  /** 이메일 확인 응답을 늦춘다(ms) */
  emailDelay?: number;
  statisticsFails?: boolean;
};

const json = (status: number, payload: unknown) => ({ status, contentType: 'application/json', body: JSON.stringify(payload) });

/** 인증 관련 API만 흉내 낸다. 가입·로그인 화면은 백엔드 없이 확인한다. */
export async function mockAuth(page: Page, options: AuthMockOptions = {}) {
  const sent: SentRequest[] = [];
  const checks: { email: string[]; nickname: string[] } = { email: [], nickname: [] };
  let loggedIn = options.member ?? false;
  let healthAgreed = options.healthData?.agreed ?? false;

  const pick = (value: AuthMockOptions['email'], input: string): Availability =>
    typeof value === 'function' ? value(input) : (value ?? true);

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    if (method !== 'GET' && path !== '/api/events') {
      let body: Record<string, unknown> | null = null;
      try {
        body = request.postDataJSON() as Record<string, unknown> | null;
      } catch {
        body = null;
      }
      sent.push({ method, path, body });
    }

    if (path === '/api/events') return route.fulfill(json(200, { success: true, data: null }));
    if (path === '/api/users/me') {
      return loggedIn
        ? route.fulfill(json(200, { success: true, data: { id: 7, nickname: '담담한하루', role: 'USER' } }))
        : route.fulfill(json(401, { success: false, message: '인증이 필요합니다.' }));
    }
    if (path === '/api/auth/email/check') {
      const email = url.searchParams.get('email') ?? '';
      checks.email.push(email);
      const result = pick(options.email, email);
      if (options.emailDelay) await new Promise((resolve) => setTimeout(resolve, options.emailDelay));
      if (result === 'fail') return route.fulfill(json(500, { success: false, message: '일시적인 오류' }));
      return route.fulfill(json(200, { success: true, data: { available: result } }));
    }
    if (path === '/api/auth/nickname/check') {
      const nickname = url.searchParams.get('nickname') ?? '';
      checks.nickname.push(nickname);
      const result = pick(options.nickname, nickname);
      if (result === 'fail') return route.fulfill(json(500, { success: false, message: '일시적인 오류' }));
      return route.fulfill(json(200, { success: true, data: { available: result } }));
    }
    if (path === '/api/auth/signup') {
      const reply = options.signup ?? { status: 201 };
      if (reply.status >= 400) return route.fulfill(json(reply.status, { success: false, message: reply.message, code: reply.code }));
      return route.fulfill(json(201, { success: true, data: null }));
    }
    if (path === '/api/auth/login') {
      const reply = options.login ?? { status: 200 };
      if (reply.status >= 400) return route.fulfill(json(reply.status, { success: false, message: reply.message, code: reply.code }));
      loggedIn = true;
      return route.fulfill(json(200, { success: true, data: { userId: 7, nickname: '담담한하루', role: 'USER' } }));
    }
    if (path === '/api/auth/oauth/complete-profile') {
      const reply = options.completeProfile ?? { status: 200 };
      if (reply.status >= 400) return route.fulfill(json(reply.status, { success: false, message: reply.message }));
      loggedIn = true;
      return route.fulfill(json(200, { success: true, data: { userId: 8, nickname: '소셜별명', role: 'USER' } }));
    }
    if (path === '/api/users/me/consents/health-data') {
      if (method === 'GET') {
        if (healthAgreed && options.healthData?.failRefetch) return route.fulfill(json(500, { success: false, message: '조회 실패' }));
        return route.fulfill(json(200, { success: true, data: { agreed: healthAgreed } }));
      }
      if (options.healthData?.failUpdate) return route.fulfill(json(500, { success: false, message: '동의를 저장하지 못했어요.' }));
      healthAgreed = true;
      return route.fulfill(json(200, { success: true, data: { agreed: true } }));
    }
    if (path === '/api/users/me/consents/health-statistics') {
      if (method !== 'GET' && options.statisticsFails) return route.fulfill(json(500, { success: false, message: '실패' }));
      return route.fulfill(json(200, { success: true, data: { agreed: method !== 'GET' } }));
    }
    if (path === '/api/auth/logout') return route.fulfill(json(200, { success: true, data: null }));
    // 그 밖의 조회는 빈 응답(화면 확인에 필요 없는 영역)
    if (method === 'GET') return route.fulfill(json(200, { success: true, data: null }));
    return route.fulfill(json(404, { success: false, message: 'not mocked' }));
  });

  return { sent, checks };
}
