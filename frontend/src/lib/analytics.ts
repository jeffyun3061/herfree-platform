'use client';

export type AnalyticsEventName =
  | 'page_view'
  | 'signup_started'
  | 'login_click'
  | 'consult_click'
  | 'journal_start_click'
  | 'community_open'
  | 'qna_open'
  | 'content_open'
  | 'video_open'
  | 'signup_completed'
  | 'login_succeeded'
  | 'post_created'
  | 'journal_created'
  | 'password_reset_requested'
  | 'admin_action'
  | 'test_intro_view'
  | 'test_start'
  | 'test_complete'
  | 'test_result_view'
  | 'recovery_guide_click';

/** 횟수만 세는 이벤트. 세션 ID를 붙이지 않고 외부 분석 도구에도 보내지 않는다. 회원 연결은 서버가 끊는다. */
const COUNT_ONLY_EVENTS: readonly AnalyticsEventName[] = [
  'test_intro_view',
  'test_start',
  'test_complete',
  'test_result_view',
  'recovery_guide_click',
];

const SESSION_KEY = 'herfree_analytics_session';
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || 'https://app.posthog.com';

function canTrack(): boolean {
  if (typeof window === 'undefined') return false;
  return navigator.doNotTrack !== '1';
}

function getSessionId(): string {
  const existing = window.localStorage.getItem(SESSION_KEY);
  if (existing) return existing;

  const webCrypto = window.crypto;
  const generated =
    typeof webCrypto.randomUUID === 'function'
      ? webCrypto.randomUUID()
      : `${Date.now()}-${Array.from(webCrypto.getRandomValues(new Uint32Array(4)))
          .map((value) => value.toString(36))
          .join('')}`;
  window.localStorage.setItem(SESSION_KEY, generated);
  return generated;
}

function currentRoute(): string {
  return window.location.pathname;
}

async function sendBackendEvent(eventName: AnalyticsEventName, route: string, sessionId?: string) {
  await fetch('/api/events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ eventName, route: route.split('?')[0], sessionId }),
    keepalive: true,
    credentials: 'same-origin',
  });
}

async function sendPostHogEvent(eventName: AnalyticsEventName, route: string, sessionId: string) {
  if (!POSTHOG_KEY) return;

  // 외부 분석 도구에는 쿼리스트링과 자유입력값을 보내지 않는다.
  await fetch(`${POSTHOG_HOST.replace(/\/$/, '')}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: POSTHOG_KEY,
      event: eventName,
      distinct_id: sessionId,
      properties: {
        route: route.split('?')[0],
        app: 'herfree',
      },
    }),
    keepalive: true,
  });
}

export function captureEvent(eventName: AnalyticsEventName, route = currentRoute()): void {
  if (!canTrack()) return;

  try {
    if (COUNT_ONLY_EVENTS.includes(eventName)) {
      void sendBackendEvent(eventName, route).catch(() => undefined);
      return;
    }
    const sessionId = getSessionId();
    void sendBackendEvent(eventName, route, sessionId).catch(() => undefined);
    void sendPostHogEvent(eventName, route, sessionId).catch(() => undefined);
  } catch {
    // 분석 실패가 기록·상담 같은 핵심 흐름을 막으면 안 된다.
  }
}
