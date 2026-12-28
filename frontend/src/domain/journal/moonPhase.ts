/** 그날 밤의 달 모양. 새 달(2026-12-09 00:52 UTC)에서 평균 주기로 세므로 실제와 반나절쯤 다를 수 있다. */
const NEW_MOON_MS = Date.UTC(2026, 11, 9, 0, 52);
const SYNODIC_DAYS = 29.530588;
const DAY_MS = 86_400_000;
const TILT = (-18 * Math.PI) / 180;
const SOFTNESS = 0.24;

/** 0은 새 달, 0.5는 보름달. 한국의 밤 9시를 기준으로 본다. */
export function moonAge(isoDate: string): number {
  const days = (Date.parse(`${isoDate}T12:00:00Z`) - NEW_MOON_MS) / DAY_MS / SYNODIC_DAYS;
  return days - Math.floor(days);
}

/** 달 가운데를 0, 가장자리를 1로 본 자리(x, y)가 얼마나 밝은지. 0은 그늘, 1은 환한 곳. */
export function moonLight(x: number, y: number, age: number): number {
  const lit = (1 - Math.cos(2 * Math.PI * age)) / 2;
  if (lit > 0.985) return 1;
  const across = x * Math.cos(TILT) - y * Math.sin(TILT);
  const depth = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const angle = Math.acos(1 - 2 * lit);
  const side = age > 0.5 ? -1 : 1;
  const facing = across * side * Math.sin(angle) - depth * Math.cos(angle);
  const edge = Math.min(1, Math.max(0, (facing + SOFTNESS * 0.3) / SOFTNESS));
  return edge * edge * (3 - 2 * edge);
}
