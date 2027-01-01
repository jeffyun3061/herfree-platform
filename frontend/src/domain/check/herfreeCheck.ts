/** 헤르페스 오해 퀴즈. 결과가 H.Free Journey의 어느 STEP부터 볼지 정한다. 답은 화면 안에서만 쓰고 저장하거나 보내지 않는다. */
export type CheckAnswer = 'yes' | 'no' | 'unsure';

export const CHECK_ANSWERS: { key: CheckAnswer; label: string }[] = [
  { key: 'yes', label: '맞아요' },
  { key: 'no', label: '아니에요' },
  { key: 'unsure', label: '잘 모르겠어요' },
];

/** 문제 아래 '근거 보기'에 나오는 자료. */
export const CHECK_SOURCES = {
  cdc: { label: '미국 질병통제예방센터(CDC) 헤르페스 진료지침', href: 'https://www.cdc.gov/std/treatment-guidelines/herpes.htm' },
  who: { label: '세계보건기구(WHO) 헤르페스 안내', href: 'https://www.who.int/news-room/fact-sheets/detail/herpes-simplex-virus' },
  nhs: { label: '영국 국가보건서비스(NHS) 생식기 헤르페스 안내', href: 'https://www.nhs.uk/conditions/genital-herpes/' },
  stress: { label: '스트레스와 재발 연구 (Cohen, 1999)', href: 'https://pubmed.ncbi.nlm.nih.gov/10665891/' },
  first: { label: '첫 증상과 과거 감염 연구 (Diamond, 1999)', href: 'https://pubmed.ncbi.nlm.nih.gov/10225590/' },
  asha: { label: '미국 성건강협회(ASHA) 치료 안내', href: 'https://www.ashasexualhealth.org/herpes-treatment/' },
  toolkit: { label: '미국 성건강협회(ASHA) 피검사 안내', href: 'https://admin.publichealth.lacounty.gov/DHSP/You/Herpes_Testing_Toolkit_2016.pdf' },
  kdca: { label: '질병관리청 국가건강검진 안내', href: 'https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6671' },
} as const;

export type CheckQuestion = {
  statement: string;
  answer: Exclude<CheckAnswer, 'unsure'>;
  /** 이 문제를 다루는 STEP 번호. STEP마다 3문제씩이고 맞아요·아니에요가 섞여 있다. */
  step: number;
  /** 정답 바로 아래에 나오는 짧은 설명. 결과 화면의 다시 볼 문제에도 쓴다. */
  fact: string;
  /** 왜 그런지, 그래서 어떻게 하면 되는지 문단으로 나눈 설명. 마지막 문단은 일상으로 돌아가는 말이다. 문제를 푼 직후에만 보여준다. */
  more: string[];
  /** 의학 사실을 다룬 문제의 근거. 마음과 관계를 다룬 문제에는 없을 수 있다. */
  sources: (keyof typeof CHECK_SOURCES)[];
};

/**
 * 근거(2026-12-26 원문 확인): CDC STI Treatment Guidelines·About Genital Herpes, WHO Herpes simplex virus(2025-05-30),
 * NHS Genital herpes, ASHA Herpes Testing Toolkit(2016), Diamond 1999(첫 증상), Cohen 1999(스트레스), Tankersley 1964(아르기닌),
 * Sacks 1984(전조), Carney 1994(진단 직후 마음), Mailoo·Rampes 2017(음식). 문장을 고치면 원문과 다시 맞춰 본다.
 * 2027-01-01에 실제로 많이 묻는 질문에 맞춰 5문제를 바꿨다. CDC(IgM·12주 재검사·1형·매일 먹는 약·콘돔), NHS(수건·목욕탕), ASHA Toolkit(수치·항체가 생기는 시기) 원문을 다시 확인했다.
 */
export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    statement: '재발했다면 내가 관리를 못한 탓이에요.',
    answer: 'no',
    step: 3,
    fact: '잘 쉬고 건강하게 지내는 사람도 재발할 수 있어요.',
    more: [
      '저도 처음에는 한 달에 한 번꼴로 재발했어요. 왜 나만 이렇게 자주 재발하나 싶어 억울하기도 했고요.',
      '오래 이어진 스트레스가 재발과 관련 있다는 연구는 있어요. 그래도 이번 재발이 무엇 때문인지 딱 집어내기는 어려워요.',
      '어제 잠을 조금 못 잤다고, 피곤했다고 자신을 탓하지 마세요. 재발은 여러분이 관리를 못 했다는 성적표가 아니에요.',
    ],
    sources: ['stress'],
  },
  {
    statement: '피검사가 음성이어도 나중에 다시 받아봐야 할 때가 있어요.',
    answer: 'yes',
    step: 2,
    fact: '감염된 지 얼마 되지 않았다면 음성으로 나올 수 있어요.',
    more: [
      '피검사는 바이러스 자체가 아니라 우리 몸에서 만들어진 항체를 확인하는 검사예요.',
      '최근 감염이 의심된다면 12주가 지난 뒤 다시 검사받는 것을 권해요.',
      '물집이나 상처가 있다면 항체가 생길 때까지 기다리지 말고, 병원에서 해당 부위를 직접 검사받아 보세요.',
    ],
    sources: ['cdc', 'toolkit'],
  },
  {
    statement: '첫 증상이 나왔으니 지금 만나는 사람이 옮긴 거예요.',
    answer: 'no',
    step: 1,
    fact: '처음 증상이 나타난 때와 실제로 감염된 때는 다를 수 있어요.',
    more: [
      '저도 확진받고 당시 만나던 사람과 누가 옮겼는지를 두고 참 많이 다퉜어요.',
      '그런데 첫 증상으로 병원을 찾은 것으로 보이는 498명을 조사했더니, 그중 41명은 이미 오래전에 감염된 흔적이 있었어요. 감염된 줄 모르고 지내다가 뒤늦게 증상이 나타나기도 하는 거예요.',
      '저도 그때 이걸 알았더라면 서로에게 상처 주는 말을 조금은 덜 했을 것 같아요. 지금 만나는 사람이 옮겼다고 미리 단정하지 마세요.',
    ],
    sources: ['first'],
  },
  {
    statement: '헤르페스가 있다고 말하면 다 떠나요.',
    answer: 'no',
    step: 6,
    fact: '모든 사람이 같은 선택을 하는 건 아니에요.',
    more: [
      '상대에게 이야기하면 무조건 떠날 것 같죠? 저도 그게 참 두려웠어요.',
      '그런데 처음 듣는 이야기라 생각할 시간이 필요한 사람도 있고, 함께 관리할 방법을 알아보는 사람도 있어요.',
      '아직 상대방은 아무 말도 하지 않았는데, 혼자서 거절당할 것이라고 미리 결정하지 않았으면 좋겠어요.',
    ],
    sources: [],
  },
  {
    statement: '확진되면 누구나 약을 매일 먹어야 해요.',
    answer: 'no',
    step: 4,
    fact: '누구나 매일 먹어야 하는 건 아니에요.',
    more: [
      '처음 생식기 헤르페스 증상이 나타났다면 항바이러스제 치료를 권해요. 이후에는 재발할 때만 약을 먹는 방법도 있고, 매일 약을 먹으면서 재발과 전파 위험을 줄이는 억제요법도 있어요.',
      '약을 오래 먹으면 내성이 생길까 걱정하는 분들이 있는데, 면역 기능이 정상인 사람에게 항바이러스제 내성이 생기는 경우는 드물어요.',
      '굳이 아픈 걸 참을 필요는 없어요. 나에게 맞는 방법을 의사 선생님과 상의해 보세요.',
    ],
    sources: ['cdc'],
  },
  {
    statement: '헤르페스가 있어도 목욕탕에 가고 가족과 수건을 같이 써도 돼요.',
    answer: 'yes',
    step: 7,
    fact: '생식기 헤르페스는 목욕탕 물이나 수건으로 옮는 질환이 아니에요.',
    more: [
      '생식기 헤르페스는 주로 감염 부위의 피부나 점막이 직접 닿을 때 옮아요. 수영장, 사우나, 변기도 걱정하지 않아도 돼요.',
      '다만 물집이나 상처가 있는 동안에는 자극이 될 수 있으니 물놀이를 잠시 쉬는 것이 좋아요. 입술에 증상이 있다면 나을 때까지 뽀뽀하거나 침이 묻은 물건을 함께 쓰는 것은 피해주세요.',
      '가족과의 식사나 여행, 친구들과의 물놀이를 포기하지 않아도 돼요.',
    ],
    sources: ['nhs', 'who'],
  },
  {
    statement: '헤르페스가 있으면 내 몸이 더러워진 거예요.',
    answer: 'no',
    step: 5,
    fact: '몸이 더러워진 게 아니라, 그냥 바이러스에 감염된 거예요.',
    more: [
      '평소보다 더 깨끗하게 씻으려고 애쓸 필요도 없고, 소독할 필요도 없어요.',
      '헤르페스에 걸리기 전에도, 걸리고 난 지금도 여러분은 똑같은 사람이에요.',
    ],
    sources: [],
  },
  {
    statement: '피검사 수치를 보면 언제 옮았는지 알 수 있어요.',
    answer: 'no',
    step: 2,
    fact: '피검사 수치로는 언제, 누구에게 옮았는지 알 수 없어요.',
    more: [
      'IgM이 양성이라고 꼭 최근에 감염된 것은 아니에요. 재발했을 때도 양성이 나올 수 있어서 헤르페스 감염 여부를 판단하는 검사로 권장하지 않아요.',
      'IgG 수치가 높다고 바이러스가 많거나 증상이 심한 것도 아니에요. 반대로 낮은 양성 수치는 실제로 감염되지 않았는데 양성으로 나오는 경우도 있어 추가 확인이 필요할 수 있어요.',
      '검사 결과지에 적힌 숫자만 보고 언제, 누구에게 옮았는지 판단하지 마세요.',
    ],
    sources: ['cdc', 'toolkit'],
  },
  {
    statement: '헤르페스가 있는 줄 모르고 지내는 사람이 많아요.',
    answer: 'yes',
    step: 1,
    fact: '헤르페스에 감염되어도 아무런 증상이 없거나, 증상이 너무 가벼워 감염 사실을 모르는 경우가 많아요.',
    more: [
      '단순한 뾰루지나 피부 트러블로 생각하고 지나가는 사람도 있어요. 확진을 받아서 알게 된 사람도 있고, 아직 모르고 지내는 사람도 있어요.',
      '당신만 이런 질환을 가지고 살아가는 것이 아니에요.',
    ],
    sources: ['who'],
  },
  {
    statement: '1형도 생식기에 생길 수 있어요.',
    answer: 'yes',
    step: 3,
    fact: '입술에 생기면 무조건 1형이고, 생식기에 생기면 무조건 2형인 것은 아니에요.',
    more: [
      '입술 헤르페스가 있는 사람과 구강성교를 하다가 생식기에 1형이 옮을 수도 있어요.',
      '생식기 헤르페스 1형은 일반적으로 2형보다 재발이 적은 편이에요.',
      '물집이나 상처가 있다면 병변 검사를 통해 어떤 유형인지 확인할 수 있어요.',
    ],
    sources: ['cdc', 'who'],
  },
  {
    statement: '물집이 있을 때만 조심하면 옮길 걱정이 없어요.',
    answer: 'no',
    step: 6,
    fact: '물집이 없고 아무런 느낌이 없는 날에도 바이러스가 피부 표면으로 나올 수 있어요. 이를 ‘무증상 바이러스 배출’이라고 해요.',
    more: [
      '전조증상이 있거나 재발했을 때는 다 나을 때까지 관계를 쉬고, 평소에는 콘돔을 사용하는 것이 좋아요.',
      '상대방에게 옮길까 걱정된다면 항바이러스제 억제요법도 의사 선생님과 상의해 볼 수 있어요.',
      '옮을 가능성이 있다고 해서 연애나 성관계를 포기해야 한다는 뜻은 아니에요.',
    ],
    sources: ['cdc', 'nhs'],
  },
  {
    statement: '헤르페스가 있어도 연애하고 결혼할 수 있어요.',
    answer: 'yes',
    step: 5,
    fact: '헤르페스가 있어도 연애하고 결혼하는 사람들이 있어요.',
    more: [
      '저도 처음에는 앞으로 연애는 어떻게 하고 결혼은 할 수 있을까 싶었어요. 그런데 지금 저는 결혼해서 두 아이를 키우며 살고 있어요.',
      '물론 상대방에게 이야기하고 함께 관리하는 과정은 필요해요.',
      '그렇다고 누군가를 좋아하는 것부터 포기하지는 마세요.',
    ],
    sources: [],
  },
  {
    statement: '재발을 막으려면 초콜릿과 견과류를 끊어야 해요.',
    answer: 'no',
    step: 4,
    fact: '초콜릿이나 견과류를 먹는다고 반드시 재발하는 것은 아니에요.',
    more: [
      '초콜릿과 견과류에 든 아르기닌이 바이러스가 늘어나는 과정에 쓰여서 나온 이야기예요. 하지만 음식으로 먹었을 때 재발한다는 근거는 아직 부족해요.',
      '먹지 말라는 음식을 하나씩 따지다 보면 마음 편하게 먹을 수 있는 게 몇 가지나 되겠어요?',
      '좋아하는 음식을 먹을 때마다 재발할까 봐 걱정하는 것도 참 힘든 일이잖아요. 무조건 끊기보다는 골고루 챙겨 드세요.',
    ],
    sources: ['asha'],
  },
  {
    statement: '헤르페스가 있어도 아이를 낳을 수 있어요.',
    answer: 'yes',
    step: 7,
    fact: '헤르페스가 있어도 임신하고 건강한 아이를 낳을 수 있어요.',
    more: [
      '임신 전부터 생식기 헤르페스가 있었던 여성은 일반적으로 아기에게 옮길 위험이 낮아요. 오히려 임신 후반기에 처음 감염되는 경우를 특히 조심해야 해요.',
      '남편에게 생식기 헤르페스가 있고 임신한 아내에게는 없다면, 임신 마지막 석 달에는 질 성교를 피하는 것이 권장돼요.',
      '출산할 때 생식기에 병변이나 전조증상이 없다면 자연분만도 가능해요.',
      '임신을 준비하고 있다면 산부인과 선생님에게 미리 이야기하고 함께 관리해 나가면 됩니다.',
    ],
    sources: ['cdc', 'nhs'],
  },
  {
    statement: '재발은 처음보다 가볍고 짧게 지나가는 편이에요.',
    answer: 'yes',
    step: 3,
    fact: '일반적으로 재발할 때는 처음 증상이 나타났을 때보다 물집이 난 자리가 작고, 회복 기간도 짧은 편이에요.',
    more: [
      '처음 감염됐을 때는 심한 통증이나 발열, 몸살 등의 증상이 동반되기도 해요.',
      '물론 개인마다 차이는 있어요. 재발 증상이 평소보다 심하거나 오랫동안 낫지 않는다면 진료를 받아보세요.',
      '처음 경험했던 고통이 앞으로도 똑같이 반복되는 것은 아니에요.',
    ],
    sources: ['who', 'nhs'],
  },
  {
    statement: '인터넷에서 본 힘든 이야기가 앞으로의 내 모습이에요.',
    answer: 'no',
    step: 1,
    fact: '인터넷 경험담이 모든 사람의 이야기는 아니에요.',
    more: [
      '저도 처음에는 인터넷에서 헤르페스 이야기를 정말 많이 찾아봤어요. 힘든 사람들의 이야기를 읽다 보니 앞으로 저도 그렇게 살아갈 것 같더라고요.',
      '그런데 생각해 보면 헤르페스가 있어도 별일 없이 잘 살아가는 사람들이 굳이 매일 인터넷에 글을 남기지는 않잖아요.',
      '인터넷에서 본 이야기가 여러분의 미래는 아니에요.',
    ],
    sources: [],
  },
  {
    statement: '콘돔을 써도 옮을 가능성이 조금은 남아요.',
    answer: 'yes',
    step: 6,
    fact: '콘돔은 옮을 위험을 줄여주지만 완전히 없애지는 못해요.',
    more: [
      '콘돔이 덮지 못하는 피부로도 옮을 수 있기 때문이에요.',
      '그래도 꾸준히 쓰면 도움이 돼요. 증상이 있을 때 관계를 쉬는 것까지 함께하면 위험을 더 줄일 수 있어요.',
      '완벽하게 막지 못한다고 해서 아무것도 할 수 없는 건 아니에요.',
    ],
    sources: ['cdc', 'nhs'],
  },
  {
    statement: '완치됐다는 후기를 그대로 따라 하면 나도 완치될 수 있어요.',
    answer: 'no',
    step: 2,
    fact: '몸속에 숨어 있는 헤르페스 바이러스를 완전히 없앤다고 입증된 치료법은 아직 없어요.',
    more: [
      '저도 완치할 수 있다는 말을 믿고 싶었어요. 좋다는 걸 찾아서 여러 가지 영양제를 한꺼번에 먹기도 했고요.',
      '그런데 무엇을 먹고 재발하지 않았다는 것과 바이러스가 완전히 사라졌다는 것은 다른 이야기예요. 시간이 지나면서 재발이 저절로 줄어들기도 하거든요.',
      '완치된다는 말에 너무 많은 돈과 시간을 쓰지는 않으셨으면 좋겠어요. 완치되지 않아도 관리하면서 충분히 일상을 살아갈 수 있어요.',
    ],
    sources: ['who', 'nhs'],
  },
  {
    statement: '여러 사람을 만난 사람만 헤르페스에 걸려요.',
    answer: 'no',
    step: 5,
    fact: '헤르페스는 단 한 번의 관계로도 감염될 수 있어요.',
    more: [
      '오랫동안 한 사람만 만나온 사람도 걸릴 수 있어요. 입술 헤르페스가 구강성교로 생식기에 옮기도 하고, 상대방도 자신이 감염된 줄 몰랐을 수 있어요.',
      '우리가 누군가를 좋아하고 사랑했던 게 잘못된 일은 아니잖아요.',
      '이미 지나간 일로 너무 오랫동안 자신을 괴롭히지 않았으면 좋겠어요.',
    ],
    sources: ['who', 'nhs'],
  },
  {
    statement: '재발 신호가 오면 물집이 나기 전에도 약을 먹을 수 있어요.',
    answer: 'yes',
    step: 4,
    fact: '전조증상이 나타났을 때나 병변이 생긴 후 하루 이내에 항바이러스제 치료를 시작하면 효과적이에요.',
    more: [
      '저는 재발하기 전에 전조증상을 확실하게 느끼는 편이에요. 그런데 어떤 분은 가려움으로 시작하고, 어떤 분은 신경통이나 통증이 먼저 오고, 아무런 느낌 없이 물집이 생기는 분도 있더라고요.',
      '재발했을 때 어떤 느낌이 있었는지 기록해 보세요.',
      '반복적으로 재발한다면 약을 미리 처방받아 두는 것도 좋은 방법이에요.',
    ],
    sources: ['cdc'],
  },
  {
    statement: '국가 일반건강검진을 받으면 헤르페스가 있는 게 나와요.',
    answer: 'no',
    step: 7,
    fact: '국가 일반건강검진의 기본 검사 항목에는 헤르페스 검사가 포함되어 있지 않아요.',
    more: [
      '혈액검사를 한다고 해서 몸속의 모든 바이러스나 감염성 질환을 확인하는 것은 아니에요. 헤르페스 감염 여부를 알아보려면 별도의 검사가 필요해요.',
      '감염 사실이 드러날까 걱정되어 국가건강검진을 피할 필요는 없어요. 회사가 따로 넣은 검사가 궁금하면 검진 기관에 미리 물어보면 돼요.',
    ],
    sources: ['kdca'],
  },
];

export type JourneyStep = {
  title: string;
  goal: string;
  quote: string;
  /** 글 아래 '더 읽어보기'에 보여줄 칼럼. 제목 맨 앞의 번호(#3)로 찾는다. */
  columns: number[];
};

/** STEP 1~7. 제목, 한 줄 소개, 대표 문장은 모두 진이 확정한 원고에서 가져왔고, 글은 stepArticle.ts에 같은 순서로 있다. */
export const JOURNEY_STEPS: JourneyStep[] = [
  {
    title: '헤르페스, 내 인생은 끝난 걸까?',
    goal: '확진받고 막막했던 그날, 저도 여러분과 같은 생각을 했어요.',
    quote: '지금은 남은 인생을 결정해야 하는 시간이 아니에요. 그저 오늘 하루를 잘 지나가면 됩니다.',
    columns: [3, 0],
  },
  {
    title: '헤르페스 제대로 알기',
    goal: '막연하게 무서워하기보다는 우리가 무엇을 조심해야 하는지부터 알아봐요.',
    quote: '우리가 정말 조심해야 할 것과 굳이 걱정하지 않아도 될 것은 구분했으면 좋겠어요.',
    columns: [],
  },
  {
    title: '내 몸 알아가기',
    goal: '남들과 비교하지 말고, 이제 내 몸에 조금씩 관심을 가져봐요.',
    quote: '재발은 여러분이 관리를 못 했다는 성적표가 아니에요.',
    columns: [7, 6, 5, 4],
  },
  {
    title: '나에게 맞게 관리하기',
    goal: '헤르페스를 관리하는 데 너무 많은 시간과 에너지를 쓰지 않았으면 좋겠어요.',
    quote: '필요한 것만 알아두고, 필요한 때에 대처하세요.',
    columns: [8, 9, 10],
  },
  {
    title: '나를 되찾기',
    goal: '헤르페스 때문에 포기했던 것들을 다시 생각해 봐요.',
    quote: '헤르페스에 걸렸다고 해서 꿈꾸던 삶까지 바꿀 필요는 없어요.',
    columns: [],
  },
  {
    title: '다시 사랑하기',
    goal: '헤르페스가 있어도 충분히 사랑하고 사랑받을 수 있어요.',
    quote: '여러분은 상대에게 선택받기만을 기다려야 하는 사람이 아니에요.',
    columns: [1],
  },
  {
    title: '다시 평범한 일상으로',
    goal: '완치되는 날까지 행복을 미뤄두지 마세요.',
    quote: '제가 여러분에게 바라는 건 헤르페스를 누구보다 잘 아는 사람이 되는 게 아니에요. 헤르페스를 가지고도 행복하게 살아가는 사람이 되는 거예요.',
    columns: [],
  },
];

/** 맞힌 비율로 나눈 이해 정도. 절반 아래, 절반부터, 80%부터. */
export const CHECK_LEVELS = ['알아가는 중', '꽤 알고 있어요', '잘 이해하고 있어요'] as const;

export type StepScore = { step: number; count: number };

const NEXT_STEP_COUNT = 2;
const LAST_STEP = 7;

/**
 * 틀렸거나 모르는 문제가 가장 많은 STEP이 지금 갈 곳이다. 개수가 같으면 틀린(잘못 알고 있던) 문제가 많은 쪽,
 * 그래도 같으면 앞 STEP이 먼저다. 다 맞히면 마지막 STEP으로 간다.
 */
export function getCheckResult(answers: readonly (CheckAnswer | undefined)[]) {
  const known: CheckQuestion[] = [];
  const review: CheckQuestion[] = [];
  const scores = new Map<number, StepScore & { wrong: number }>();
  CHECK_QUESTIONS.forEach((question, index) => {
    const answer = answers[index];
    if (answer === question.answer) {
      known.push(question);
      return;
    }
    review.push(question);
    const score = scores.get(question.step) ?? { step: question.step, count: 0, wrong: 0 };
    score.count += 1;
    if (answer === 'yes' || answer === 'no') score.wrong += 1;
    scores.set(question.step, score);
  });
  const [first = { step: LAST_STEP, count: 0 }, ...rest]: StepScore[] = [...scores.values()]
    .sort((a, b) => b.count - a.count || b.wrong - a.wrong || a.step - b.step)
    .map(({ step, count }) => ({ step, count }));
  const share = known.length / CHECK_QUESTIONS.length;
  return { known, review, level: share >= 0.8 ? 2 : share >= 0.5 ? 1 : 0, first, next: rest.slice(0, NEXT_STEP_COUNT) };
}

/** 정해 둔 순서대로 칼럼을 찾는다. 숨겼거나 지운 칼럼은 빠진다. */
export function pickStepColumns<T extends { title: string }>(contents: readonly T[], numbers: readonly number[]): T[] {
  return numbers.flatMap((number) => contents.find(({ title }) => new RegExp(`^#${number}(?!\\d)`).test(title.trim())) ?? []);
}

export const stepHref = (step: number) => `/check/read?step=${step}`;

/** 주소의 ?step= 값. 1~7이 아니면 null. */
export function parseStep(value: string | string[] | undefined): number | null {
  return typeof value === 'string' && /^[1-7]$/.test(value) ? Number(value) : null;
}
