import type { ReactNode } from 'react';

export const POPULAR_FAQ_TITLE = '가장 많이 찾는 질문';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** 일지의 달·알약 그림과 같은 결의 색칠 그림. 분류 이름이 바뀌면 그림만 빠진다. */
const PICTURES: Record<string, ReactNode> = {
  [POPULAR_FAQ_TITLE]: (
    <>
      <path d="M24 5C12.4 5 4 12 4 21.4c0 5.6 3 10.4 7.8 13.4L10 43l9.600-5.700c1.400.3 2.900.4 4.400.4 11.600 0 20-7 20-16.300S35.600 5 24 5z" fill="#FFD27A" />
      <path d="M18.600 17.600c.3-3.200 2.500-5.200 5.600-5.200 3.300 0 5.600 2 5.600 4.900 0 2.200-1.100 3.400-2.900 4.600-1.700 1.100-2.400 1.900-2.400 3.700" {...line} stroke="#8A5A12" strokeWidth="3.2" />
      <circle cx="24.400" cy="30.800" r="2.1" fill="#8A5A12" />
    </>
  ),
  확진초기: (
    <>
      <path d="M12 29h24l-2.600 12.200a3 3 0 0 1-2.900 2.300h-13a3 3 0 0 1-2.900-2.300z" fill="#E59A73" />
      <rect x="9.500" y="25" width="29" height="6.500" rx="3" fill="#F2B08C" />
      <path d="M24 25V13.500" {...line} stroke="#3F8F6F" strokeWidth="3" />
      <path d="M24 16.500C23.500 9.500 18 6 9.500 6.500 10 14 15.500 18 24 16.500z" fill="#7CC49A" />
      <path d="M24 20c.4-6.500 5.500-10.500 14-10-.6 7.500-6 11.500-14 10z" fill="#5DAE86" />
    </>
  ),
  기초정보: (
    <>
      <path d="M24 12.500C20.500 9.600 15.500 8.500 8 8.500a3 3 0 0 0-3 3V34a3 3 0 0 0 3 3c7 0 12.500 1 16 4z" fill="#A9C7E8" />
      <path d="M24 12.500c3.500-2.900 8.500-4 16-4a3 3 0 0 1 3 3V34a3 3 0 0 1-3 3c-7 0-12.500 1-16 4z" fill="#C6DBF2" />
      <path d="M10.500 17c3.500.1 6.500.6 9 1.700M10.500 24c3.500.1 6.500.6 9 1.700M37.500 17c-3.500.1-6.500.6-9 1.700M37.500 24c-3.500.1-6.500.6-9 1.700" {...line} stroke="#4F7FB0" strokeWidth="2.2" />
    </>
  ),
  연애고지: (
    <>
      <path d="M19 6C10.500 6 4 11 4 17.800c0 4 2.200 7.300 5.700 9.400L8.500 33l6.800-4c1.200.2 2.400.4 3.700.4 8.500 0 15-5 15-11.600S27.500 6 19 6z" fill="#F9C9B6" />
      <path d="M31 19.500c-7.200 0-13 4.300-13 10.200s5.800 10.200 13 10.200c1 0 2-.1 3-.3l6 3.400-1-5c3.100-1.900 5-4.800 5-8.300 0-5.900-5.800-10.200-13-10.200z" fill="#7CC4AE" />
      <path d="M31 35.500c-3.300-2.100-5.400-4-5.400-6.300a2.900 2.900 0 0 1 5.400-1.600 2.900 2.900 0 0 1 5.400 1.600c0 2.300-2.100 4.200-5.400 6.300z" fill="#FFFDF8" />
    </>
  ),
  재발관리: (
    <>
      <rect x="5" y="8.500" width="38" height="34" rx="7" fill="#FFF1D2" />
      <path d="M12 8.500h24a7 7 0 0 1 7 7V19H5v-3.500a7 7 0 0 1 7-7z" fill="#F0A36B" />
      <path d="M15 5v7M33 5v7" {...line} stroke="#A85F2C" strokeWidth="3" />
      <path d="M16.500 30.500l5.300 5.200 10-10.200" {...line} stroke="#3F8F6F" strokeWidth="3.6" />
    </>
  ),
  치료정보: (
    <g transform="rotate(-45 24 24)">
      <path d="M24 14.500h9.500a9.500 9.500 0 0 1 0 19H24z" fill="#FFE3A6" />
      <path d="M24 14.500h-9.500a9.500 9.500 0 0 0 0 19H24z" fill="#5DAE96" />
      <path d="M12 19.500c.8-.7 1.900-1 3-1h5" {...line} stroke="#FFFDF8" strokeOpacity=".75" strokeWidth="2.4" />
    </g>
  ),
  '검사·진단': (
    <>
      <path d="M29.500 30l11 11" {...line} stroke="#8A6B2A" strokeWidth="6" />
      <circle cx="20.500" cy="20.500" r="15.500" fill="#8FB6DE" />
      <circle cx="20.500" cy="20.500" r="10.800" fill="#EAF3FC" />
      <path d="M13.500 21h3.600l2.400-5 3 9.500 2-4.500h3" {...line} stroke="#D9573F" strokeWidth="2.4" />
    </>
  ),
  마음건강: (
    <>
      <path d="M24 42C12 33.500 4.500 27 4.500 18.500A10.500 10.500 0 0 1 24 13a10.500 10.500 0 0 1 19.500 5.500C43.500 27 36 33.500 24 42z" fill="#F2917C" />
      <path d="M11.500 18.500c0-2.700 1.800-4.800 4.300-5.200" {...line} stroke="#FFE3D8" strokeWidth="3" />
    </>
  ),
  '서비스 이용': (
    <>
      <rect x="12" y="4" width="24" height="40" rx="6.500" fill="#4E8C80" />
      <rect x="15" y="9" width="18" height="28" rx="2.500" fill="#E6F2EC" />
      <path d="M19 16h10M19 21.500h10M19 27h6" {...line} stroke="#5DAE96" strokeWidth="2.6" />
      <circle cx="24" cy="40.500" r="1.500" fill="#E6F2EC" />
    </>
  ),
};

export function FaqPicture({ name }: { name: string }) {
  const picture = PICTURES[name];
  if (!picture) return null;
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0" aria-hidden>
      {picture}
    </svg>
  );
}
