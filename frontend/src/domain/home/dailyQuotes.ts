import { buildPublicPath } from '@/domain/assets/static';

export type DailyQuote = { text: string; author: string; source: string; image: string };

const quote = (text: string, author: string, source: string, photo: string): DailyQuote => ({
  text, author, source, image: buildPublicPath(`images/daily/${photo}.webp`),
});

/**
 * 원문을 확인하고 저작권이 끝난 글만 새로 옮겼다. \n은 읽는 호흡에 맞춘 줄바꿈이다.
 * 사진은 모두 StockSnap CC0: road XQKV2FSQMS, lake HIZQN4OYDX, rain 31MOFL5C6N, spring U4LXCDUY2Y, coast VNBODCZ7CM,
 * tree 3CZQTWV88E, pinksky RTDOGZXO7O, pines ZBALUWF8O1, harbor UU2G0PTZRU, dusk 7ERDZSGH9T
 */
export const DAILY_QUOTES: DailyQuote[] = [
  quote('앞날을 미리 걱정하지 마라.\n그날이 오면 지금의 지혜로 맞으면 된다.', '마르쿠스 아우렐리우스', '명상록', 'road'),
  quote('아무리 험한 날도 시간은 흘러 지나간다.', '셰익스피어', '맥베스', 'lake'),
  quote('거센 바람은 아침 내내 불지 않고, 소나기는 하루 종일 내리지 않는다.', '노자', '도덕경', 'rain'),
  quote('겨울이 오면,\n봄도 멀지 않으리.', '셸리', '서풍에 부치는 노래', 'spring'),
  quote('세상은 고통으로 가득하지만, 그것을 이겨내는 일로도 가득하다.', '헬렌 켈러', '낙관주의', 'coast'),
  quote('나는 있는 그대로 존재한다.\n그것으로 충분하다.', '월트 휘트먼', '나 자신의 노래', 'tree'),
  quote('내일은 아직 아무 실수도 하지 않은 새로운 날이에요.', '몽고메리', '빨강머리 앤', 'pinksky'),
  quote('덕은 외롭지 않다.\n반드시 이웃이 있다.', '공자', '논어', 'pines'),
  quote('친구들이 건넨 따뜻한 말에 나는 큰 위로를 받았다.', '세네카', '도덕 편지', 'harbor'),
  quote('잠은 헝클어진 근심의 실타래를 다시 짜 준다.', '셰익스피어', '맥베스', 'dusk'),
];
