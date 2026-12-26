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
 */
export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    statement: '재발했다면 내가 관리를 못한 탓이에요.',
    answer: 'no',
    step: 3,
    fact: '충분히 쉬고 건강하게 생활하는 사람도 재발할 수 있어요.',
    more: [
      '오래 지속되는 스트레스와 재발 사이에 관련성이 있다는 연구가 있지만, 재발의 원인을 항상 정확하게 알아낼 수 있는 것은 아니에요.',
      '어제 잠을 조금 못 잤다고, 피곤했다고, 스트레스를 받았다고 자신을 탓하지 마세요. 재발은 관리에 실패했다는 증거가 아니에요.',
    ],
    sources: ['stress'],
  },
  {
    statement: '생식기 헤르페스가 있어도 가족과 수건이나 수저를 같이 써도 돼요.',
    answer: 'yes',
    step: 2,
    fact: '수건이나 식기를 함께 사용하는 일반적인 가족생활은 걱정하지 않아도 돼요.',
    more: [
      '생식기 헤르페스는 주로 감염 부위의 피부나 점막이 직접 접촉할 때 전파돼요.',
      '다만 입술 헤르페스 증상이 있다면 나을 때까지 뽀뽀하거나 침이 묻은 물건을 함께 사용하는 것은 피해주세요.',
      '아이를 안아주고, 가족과 함께 식사하는 평범한 일상까지 포기할 필요는 없어요.',
    ],
    sources: ['nhs', 'who'],
  },
  {
    statement: '첫 증상이 나왔으니 지금 만나는 사람이 옮긴 거예요.',
    answer: 'no',
    step: 1,
    fact: '처음 증상이 나타난 시점과 실제 감염된 시점은 다를 수 있어요.',
    more: [
      '처음 생식기 헤르페스 증상을 경험한 것으로 보이는 498명을 조사한 연구에서 41명은 이미 과거에 헤르페스 2형에 감염된 흔적이 확인됐어요. 오랫동안 감염 사실을 모르고 지내다가 뒤늦게 증상이 나타날 수도 있다는 뜻이에요.',
      '검사 결과만으로 언제, 누구에게 감염됐는지 단정하거나 상대방의 외도를 판단할 수는 없어요.',
    ],
    sources: ['first'],
  },
  {
    statement: '헤르페스가 있다고 말하면 다 떠나요.',
    answer: 'no',
    step: 6,
    fact: '누군가는 관계를 이어가는 것을 망설일 수도 있지만, 누군가는 함께 관리할 방법을 찾아가기도 해요.',
    more: [
      '상대가 바로 대답하지 못한다고 해서 거절을 의미하는 것도 아니에요. 처음 듣는 이야기라 이해하고 알아볼 시간이 필요할 수 있거든요.',
      '상대방의 선택은 존중해야 하지만, 그 선택이 당신이라는 사람의 가치를 결정하는 것은 아니에요.',
    ],
    sources: [],
  },
  {
    statement: '약을 자주 먹으면 내성이 생겨서 나중에는 안 들어요.',
    answer: 'no',
    step: 4,
    fact: '면역 기능이 정상인 사람에게 항바이러스제 내성이 생기는 경우는 드물어요.',
    more: [
      '항바이러스제는 바이러스의 증식을 억제하지만, 신경에 잠복해 있는 바이러스까지 완전히 제거하지는 못해요.',
      '그래서 약을 먹고 나았는데 다시 재발했다고 해서 내성이 생긴 것은 아니에요. 내성이 걱정돼 필요한 치료를 무조건 참을 필요는 없어요.',
    ],
    sources: ['cdc'],
  },
  {
    statement: '헤르페스가 있어도 수영장이나 목욕탕에 가도 돼요.',
    answer: 'yes',
    step: 7,
    fact: '생식기 헤르페스는 수영장이나 목욕탕의 물을 통해 전파되는 질환이 아니에요.',
    more: [
      '같은 욕조나 사우나를 이용하는 일상적인 활동도 괜찮아요. 다만 물집이나 상처가 있는 동안에는 피부 자극이나 상처 관리를 위해 잠시 쉬는 것이 좋아요.',
      '헤르페스 때문에 가족과의 여행이나 친구들과의 물놀이를 포기하지 않아도 돼요.',
    ],
    sources: ['nhs'],
  },
  {
    statement: '헤르페스가 있으면 내 몸이 더러워진 거예요.',
    answer: 'no',
    step: 5,
    fact: '헤르페스는 바이러스 때문에 생기는 질환이지, 위생 상태나 도덕성을 평가하는 기준이 아니에요.',
    more: [
      '아무리 깨끗하게 생활하는 사람도 감염될 수 있고, 단 한 번의 성접촉으로도 감염될 수 있어요. 평소보다 더 자주 씻거나 강하게 소독할 필요도 없어요. 오히려 지나친 세정은 피부를 자극할 수 있어요.',
      '바이러스에 감염된 것이지, 당신의 몸이 더러워진 것이 아니에요.',
    ],
    sources: [],
  },
  {
    statement: '헤르페스 피검사 수치가 높으면 증상도 심한 거예요.',
    answer: 'no',
    step: 2,
    fact: '일반적인 헤르페스 IgG 피검사는 바이러스 자체의 양이 아니라, 바이러스에 대한 항체 반응을 확인하는 검사예요.',
    more: [
      '수치가 높다고 바이러스가 더 많거나, 재발이 더 잦거나, 전파 가능성이 더 높다는 뜻은 아니에요. 반대로 수치가 낮다고 증상이 가벼운 것도 아니며, 낮은 양성 결과는 추가 확인이 필요한 경우도 있어요.',
      '항체 수치를 낮추는 것을 관리의 목표로 삼을 필요는 없어요.',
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
    statement: '재발했다면 누군가에게 또 옮은 거예요.',
    answer: 'no',
    step: 3,
    fact: '헤르페스 바이러스는 감염 이후 신경에 잠복해 있다가 다시 활성화될 수 있어요. 이것을 재발이라고 해요.',
    more: [
      '그래서 오랫동안 성관계를 하지 않았거나 새로운 사람을 만나지 않았어도 재발할 수 있어요. 재발 자체가 새로운 감염을 의미하지는 않아요.',
      '다만 평소와 다른 부위에 증상이 나타나거나 양상이 다르다면 진료를 통해 확인해 보세요.',
    ],
    sources: ['nhs', 'who'],
  },
  {
    statement: '물집이 있을 때만 조심하면 옮길 걱정이 없어요.',
    answer: 'no',
    step: 6,
    fact: '물집이나 상처가 없더라도 바이러스가 피부 표면으로 배출되는 경우가 있어요. 이를 ‘무증상 바이러스 배출’이라고 해요.',
    more: [
      '따끔거리는 전조증상이 있거나 재발한 기간에는 성접촉을 피하고, 평소에는 콘돔을 사용하는 것이 전파 위험을 낮추는 데 도움이 돼요.',
      '전파 위험을 완전히 없앨 수는 없지만, 서로 알고 함께 관리하면서 위험을 줄여나갈 수 있어요.',
    ],
    sources: ['cdc', 'nhs'],
  },
  {
    statement: '헤르페스가 있어도 연애하고 결혼할 수 있어요.',
    answer: 'yes',
    step: 5,
    fact: '헤르페스가 있다고 해서 연애하거나 결혼할 수 없는 것은 아니에요.',
    more: [
      '실제로 감염 사실을 서로 알고, 함께 관리하면서 결혼하고 가정을 이루는 사람들이 있어요. 성관계를 하기 전에는 상대에게 감염 사실을 알리고, 어떻게 관리할지 함께 이야기하는 과정이 필요해요.',
      '헤르페스는 관계 속에서 함께 관리해야 할 건강 문제이지, 사랑받을 자격을 잃었다는 뜻은 아니에요.',
    ],
    sources: [],
  },
  {
    statement: '재발을 막으려면 초콜릿과 견과류를 끊어야 해요.',
    answer: 'no',
    step: 4,
    fact: '특정 음식을 먹으면 반드시 재발한다는 충분한 임상적 근거는 없어요.',
    more: [
      '헤르페스 바이러스의 증식 과정에 아르기닌이라는 아미노산이 관여해요. 초콜릿과 견과류를 피해야 한다는 이야기도 여기에서 나왔어요. 하지만 실험실에서 확인된 바이러스의 증식 원리와 실제 음식 섭취가 재발에 미치는 영향은 구분해서 생각해야 해요.',
      '좋아하는 음식을 무조건 끊기보다는 균형 잡힌 식생활을 유지하는 것이 좋아요.',
    ],
    sources: ['asha'],
  },
  {
    statement: '재발이 아예 없어야 평범하게 살 수 있어요.',
    answer: 'no',
    step: 7,
    fact: '재발이 한 번도 없어야만 행복하게 살 수 있는 것은 아니에요.',
    more: [
      '많은 사람이 시간이 지나면서 재발 빈도가 줄어드는 경험을 하지만, 몇 년 동안 괜찮다가 다시 재발하는 경우도 있어요. 오랜만에 재발했다고 그동안의 관리가 모두 실패한 것은 아니에요.',
      '재발을 줄이는 것도 중요하지만, 재발했을 때 어떻게 대처해야 하는지 알고 일상으로 돌아오는 것도 중요한 관리 방법이에요.',
    ],
    sources: ['asha'],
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
    fact: '인터넷에 올라온 경험담이 모든 감염자의 삶을 대표하는 것은 아니에요.',
    more: [
      '증상이 심하거나 힘든 일을 겪고 있는 사람은 인터넷에 도움을 요청하고 자신의 경험을 남기는 경우가 많아요. 반면 특별한 문제 없이 일상을 살아가는 사람은 굳이 헤르페스에 관한 글을 남기지 않을 수도 있어요.',
      '다른 사람의 힘든 경험이 당신에게도 반드시 일어나는 것은 아니니, 검색할수록 불안해진다면 잠시 멈춰도 괜찮아요.',
    ],
    sources: [],
  },
  {
    statement: '헤르페스가 있어도 아이를 낳을 수 있어요.',
    answer: 'yes',
    step: 6,
    fact: '헤르페스 감염 자체가 임신이나 출산을 불가능하게 만드는 것은 아니에요.',
    more: [
      '임신 전부터 생식기 헤르페스가 있었던 여성은 일반적으로 신생아에게 바이러스를 전파할 위험이 낮아요. 오히려 임신 후반기에 처음 감염되는 경우를 특히 주의해야 해요. 임신한 상대에게 생식기 헤르페스가 없다면, 임신 마지막 석 달에는 관계를 쉬라고 권해요.',
      '출산할 때 증상이나 전조증상이 없다면 자연분만도 가능하며, 증상이 있다면 제왕절개를 권고할 수 있어요.',
      '임신을 준비하거나 임신 중이라면 산부인과 의료진에게 감염 사실을 알리고 함께 관리해 나가세요.',
    ],
    sources: ['cdc', 'nhs'],
  },
  {
    statement: '완치됐다는 후기를 그대로 따라 하면 나도 완치될 수 있어요.',
    answer: 'no',
    step: 2,
    fact: '현재 의학적으로 몸속에 잠복한 헤르페스 바이러스를 완전히 제거할 수 있다고 입증된 치료법은 없어요.',
    more: [
      '다만 시간이 지나면서 재발이 줄어들거나 오랫동안 증상 없이 지내는 경우는 있어요. 특정 영양제나 치료법을 사용한 뒤 증상이 없어졌더라도 그것만으로 바이러스가 사라졌다고 판단할 수는 없어요.',
      '완치된다는 말에 조급한 마음으로 검증되지 않은 치료법이나 제품을 선택하지 않아도 돼요.',
    ],
    sources: ['who', 'nhs'],
  },
  {
    statement: '여러 사람을 만난 사람만 헤르페스에 걸려요.',
    answer: 'no',
    step: 5,
    fact: '헤르페스는 단 한 번의 성접촉으로도 감염될 수 있어요. 오랫동안 한 사람만 만나온 사람에게도 발생할 수 있는 질환이에요.',
    more: [
      '또한 입술 헤르페스가 구강성교를 통해 생식기로 전파되는 경우도 있어요.',
      '헤르페스에 감염됐다는 사실만으로 그 사람의 성생활이나 과거, 인격을 판단할 수는 없어요. 감염은 사람의 됨됨이를 증명하는 것이 아니에요.',
    ],
    sources: ['who', 'nhs'],
  },
  {
    statement: '재발 신호가 오면 물집이 나기 전에도 약을 먹을 수 있어요.',
    answer: 'yes',
    step: 4,
    fact: '항바이러스제는 재발 신호인 전조증상이 나타났을 때나 물집, 상처가 생긴 후 24시간 이내에 복용을 시작하는 것이 효과적이에요.',
    more: [
      '재발하기 전에 해당 부위가 따끔거리거나 가렵고 화끈거리는 등의 전조증상이 나타날 수 있어요. 반복적으로 재발한다면 의사와 상담해 약을 미리 처방받아 두는 방법도 있어요.',
      '자신에게 나타나는 전조증상을 알아두면 재발에도 조금 더 침착하게 대처할 수 있어요.',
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
