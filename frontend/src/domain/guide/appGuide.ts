/** 휴대폰 홈 화면에 헤르프리를 추가하는 법. 캡처가 없는 단계는 글만 보인다. */
export type AppGuideImage = { src: string; alt: string };
export type AppGuideStep = { title: string; lines?: string[]; image?: AppGuideImage };
export type AppGuideSection = { name: string; steps: AppGuideStep[]; tip?: AppGuideStep };
export type AppGuidePhone = 'android' | 'iphone';

export const APP_GUIDE_PATH = '/notice/app';
/** 이 제목으로 올린 공지는 글 대신 그림 안내 화면을 연다. */
export const APP_GUIDE_TITLE = '헤르프리를 앱처럼 쓰는 법';
/** 캡처는 모두 같은 크기다. 줄을 맞추려고 한 비율로 잘랐다. */
export const APP_GUIDE_IMAGE_SIZE = { width: 818, height: 900 };

export const APP_GUIDE_PHONES: { key: AppGuidePhone; label: string }[] = [
  { key: 'android', label: '갤럭시' },
  { key: 'iphone', label: '아이폰' },
];

const image = (name: string, alt: string): AppGuideImage => ({ src: `/images/app-guide/${name}.webp`, alt });

export const APP_GUIDE: Record<AppGuidePhone, AppGuideSection[]> = {
  android: [
    {
      name: '크롬에서 추가하기',
      steps: [
        {
          title: '오른쪽 위 점 세 개를 눌러요.',
          image: image('android-chrome-1', '크롬 주소창 오른쪽 끝의 점 세 개에 노란 테두리를 친 화면'),
        },
        {
          title: '‘설치 및 바로가기 만들기’를 눌러요.',
          lines: ['안 보이면 메뉴를 위로 밀어 올려요.', '‘홈 화면에 추가’라고 적힌 휴대폰도 있어요.'],
          image: image('android-chrome-2', '펼친 메뉴 아래쪽의 설치 및 바로가기 만들기에 노란 테두리를 친 화면'),
        },
        {
          title: '‘페이지를 앱으로 설치’를 눌러요.',
          image: image('android-chrome-3', '화면 아래에 나온 두 가지 중 위쪽 페이지를 앱으로 설치에 노란 테두리를 친 화면'),
        },
        {
          title: '‘설치’를 누르면 끝이에요.',
          image: image('android-chrome-4', '작은 창 오른쪽 아래의 설치에 노란 테두리를 친 화면'),
        },
      ],
      tip: {
        title: '아이콘 이름을 바꾸고 싶다면',
        lines: ['설치를 누르기 전에 이름을 눌러 고쳐요.', '‘건강일지’처럼 적어도 돼요.', '이름을 못 바꾸는 휴대폰도 있어요.'],
        image: image('android-chrome-name', '이름 칸을 건강일지로 고치고 노란 테두리를 친 화면'),
      },
    },
    {
      name: '삼성 인터넷에서 추가하기',
      steps: [
        { title: '메뉴(줄 세 개)를 눌러요.' },
        { title: '‘현재 페이지 추가’를 눌러요.' },
        { title: '‘홈 화면’을 골라요.' },
        { title: '‘추가’를 누르면 끝이에요.' },
      ],
    },
  ],
  iphone: [
    {
      name: '사파리에서 추가하기',
      steps: [
        { title: '공유 버튼을 눌러요.', lines: ['네모에 위쪽 화살표가 그려져 있어요.', '안 보이면 점 세 개를 먼저 눌러요.'] },
        { title: '‘홈 화면에 추가’를 눌러요.' },
        { title: '‘웹 앱으로 열기’가 보이면 켜 주세요.' },
        { title: '‘추가’를 누르면 끝이에요.', lines: ['아이콘 이름은 추가하기 전에 바꿀 수 있어요.'] },
      ],
    },
  ],
};
