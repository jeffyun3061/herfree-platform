// 날짜·숫자 표시 규칙을 한곳에 모은 순수 함수 모음
// API createdAt 등은 UTC ISO 문자열(…Z) — new Date()가 브라우저 로컬(KST)로 변환한다

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

/** 서버(UTC)와 브라우저가 같은 날짜를 그리도록 한국 시간으로 고정한 날짜 */
export function formatKstDate(isoString: string): string {
  const kst = new Date(new Date(isoString).getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10).replaceAll('-', '.');
}

/** 홈 목록용 짧은 날짜 — 올해는 `12.06`, 지난해부터는 `25.12.06` */
export function formatShortDate(isoString: string, now = new Date()): string {
  const full = formatDate(isoString);
  return full.startsWith(`${now.getFullYear()}.`) ? full.slice(5) : full.slice(2);
}

// 커뮤니티 목록에서는 절대 시각보다 상대 시각이 읽기 편하다
export function formatTimeClock(isoString: string): string {
  const date = new Date(isoString);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffMinutes < 1) return '방금 전';
  if (diffMinutes < 60) return `${diffMinutes}분 전`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}시간 전`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}일 전`;

  return formatDate(isoString);
}

/** 커뮤니티 목록용 — 일주일 안은 `3시간 전`, 그보다 오래되면 `12.06` */
export function formatFeedTime(isoString: string, now = new Date()): string {
  const diffMinutes = Math.floor((now.getTime() - new Date(isoString).getTime()) / (1000 * 60));
  if (diffMinutes < 1) return '방금 전';
  if (diffMinutes < 60) return `${diffMinutes}분 전`;
  if (diffMinutes < 60 * 24) return `${Math.floor(diffMinutes / 60)}시간 전`;
  if (diffMinutes < 60 * 24 * 7) return `${Math.floor(diffMinutes / (60 * 24))}일 전`;
  return formatShortDate(isoString, now);
}

/** 영상·칼럼 목록용 — 주·개월 단위 상대 시각 */
export function formatRelativeTimeMedia(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 1) return '오늘';
  if (diffDays < 7) return `${diffDays}일 전`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `${diffWeeks}주 전`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}개월 전`;

  return formatDate(isoString);
}

export function formatPrice(price: number | null): string {
  if (price == null) return '가격 정보 없음';
  return `${price.toLocaleString('ko-KR')}원`;
}

export function formatMemberDays(isoString: string | null | undefined): string {
  if (!isoString) return '헤르프리 회원';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const days = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  return `함께한 지 ${days}일째`;
}
