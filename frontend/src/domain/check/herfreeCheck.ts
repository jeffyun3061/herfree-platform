/** 진이 기획한 H.Free Journey v0.1의 체크. 답은 화면 안에서만 쓰고 저장하거나 보내지 않는다. */
export type CheckAnswer = 'yes' | 'no' | 'unsure';

export const CHECK_ANSWERS: { key: CheckAnswer; label: string }[] = [
  { key: 'yes', label: '맞아요' },
  { key: 'no', label: '아니에요' },
  { key: 'unsure', label: '잘 모르겠어요' },
];

export type CheckQuestion = {
  statement: string;
  answer: Exclude<CheckAnswer, 'unsure'>;
  fact: string;
};

/**
 * 근거(2026-12-25 원문 확인): CDC STI Treatment Guidelines·About Genital Herpes, WHO Herpes simplex virus(2025-05-30),
 * ACOG Genital Herpes. 문장을 고치면 원문과 다시 맞춰 본다.
 */
export const CHECK_QUESTIONS: CheckQuestion[] = [
  {
    statement: '재발은 평생 똑같은 횟수로 계속돼요.',
    answer: 'no',
    fact: '보통 첫해에 가장 잦고, 많은 분이 시간이 지나면서 줄어요. 횟수는 사람마다 달라요.',
  },
  {
    statement: '입술에 흔한 헤르페스 1형도 생식기에 생길 수 있어요.',
    answer: 'yes',
    fact: '1형은 주로 입 주변에 생기지만, 구강성교로 생식기에도 옮을 수 있어요.',
  },
  {
    statement: '증상이 없을 때는 절대 옮지 않아요.',
    answer: 'no',
    fact: '물집이 있을 때 가장 잘 옮지만, 겉으로 아무 증상이 없을 때도 옮을 수 있어요.',
  },
  {
    statement: '변기나 수영장에서도 옮을 수 있어요.',
    answer: 'no',
    fact: '변기나 수영장으로는 옮지 않아요. 주로 피부와 점막이 직접 닿을 때 옮아요.',
  },
  {
    statement: '콘돔을 쓰면 옮길 위험이 줄어요.',
    answer: 'yes',
    fact: '위험은 줄지만 콘돔이 덮지 않는 곳도 있어서 완전히 없어지지는 않아요. 증상이 있을 때는 관계를 쉬어 주세요.',
  },
  {
    statement: '약을 먹으면 몸속 바이러스가 모두 사라져요.',
    answer: 'no',
    fact: '항바이러스제는 증상을 가볍게 하고 빨리 낫게 도와줘요. 몸속에 숨은 바이러스까지 없애지는 못해요.',
  },
  {
    statement: '재발했을 때 처방약은 일찍 먹을수록 도움이 돼요.',
    answer: 'yes',
    fact: '찌릿한 느낌 같은 전조가 있을 때나 증상이 생긴 지 하루 안에 시작하면 효과가 가장 좋아요. 먹는 방법은 의료진과 미리 정해 두세요.',
  },
  {
    statement: '감염된 직후에도 피검사로 바로 알 수 있어요.',
    answer: 'no',
    fact: '항체가 생기기까지 몇 주에서 몇 달이 걸려서, 너무 일찍 검사하면 음성으로 나올 수 있어요.',
  },
  {
    statement: '헤르페스가 있으면 아이를 낳을 수 없어요.',
    answer: 'no',
    fact: '임신과 출산을 할 수 있어요. 아기에게 옮는 일을 막아야 하니, 임신하면 의료진에게 꼭 알려 주세요.',
  },
  {
    statement: '누군가 효과를 본 음식은 나에게도 똑같이 들어요.',
    answer: 'no',
    fact: '그 사람에게 그랬다는 것과 나에게도 그렇게 된다는 것은 달라요. 내 몸은 내 기록으로 살펴보는 게 좋아요.',
  },
];

export type JourneyStep = {
  concern: string;
  title: string;
  goal: string;
  quote: string;
  link: { href: string; label: string };
};

const faqCategory = (category: string) => `/qna?category=${encodeURIComponent(category)}`;

/** 기획서의 STEP 1~7. 제목과 대표 문장은 기획서 그대로다. 본문이 생기면 link를 그 화면으로 바꾼다. */
export const JOURNEY_STEPS: JourneyStep[] = [
  {
    concern: '확진받은 충격이 아직 커요',
    title: '지금 여기서 시작하기',
    goal: '이미 일어난 일과 앞으로의 삶을 나눠서 봐요.',
    quote: '수용은 감정의 종착점이 아니라 행동의 출발점입니다.',
    link: { href: faqCategory('확진초기'), label: '확진 초기 질문 보기' },
  },
  {
    concern: '어떤 정보가 맞는지 모르겠어요',
    title: '제대로 알기',
    goal: '인터넷에 떠도는 말 대신 기본 사실로 판단해요.',
    quote: '그 사람에게 그랬다는 것과 나에게도 그렇게 된다는 것은 다릅니다.',
    link: { href: faqCategory('기초정보'), label: '기초 정보 보기' },
  },
  {
    concern: '왜 재발하는지 모르겠어요',
    title: '내 몸 알아가기',
    goal: '다른 사람 이야기가 아니라 내 몸의 흐름을 살펴봐요.',
    quote: '감시는 불안을 키우고, 관찰은 데이터를 만듭니다.',
    link: { href: '/journal', label: '개인일지로 기록하기' },
  },
  {
    concern: '증상이 생기면 어떻게 할지 막막해요',
    title: '나에게 맞게 관리하기',
    goal: '증상이 생겼을 때 무엇을 할지 내 기준을 만들어요.',
    quote: '관리의 목적은 헤르페스를 하루 종일 관리하는 것이 아닙니다.',
    link: { href: faqCategory('치료정보'), label: '치료 정보 보기' },
  },
  {
    concern: '내가 작아진 것 같아요',
    title: '나를 되찾기',
    goal: '헤르페스와 나의 가치를 따로 떼어 놓고 봐요.',
    quote: '내 몸에 헤르페스가 있다는 사실과 내가 어떤 사람인지는 같은 이야기가 아닙니다.',
    link: { href: '/community', label: '다른 분들 이야기 보기' },
  },
  {
    concern: '연애와 고지가 걱정돼요',
    title: '다시 관계로',
    goal: '숨기거나 부풀리지 않고 말하고, 서로의 선택을 존중해요.',
    quote: '내가 결정할 것도 있고, 상대방이 결정할 것도 있습니다.',
    link: { href: faqCategory('연애고지'), label: '연애와 고지 질문 보기' },
  },
  {
    concern: '하루 종일 헤르페스 생각이 나요',
    title: '다시 평범한 일상으로',
    goal: '필요한 관리만 남기고 내 하루로 돌아가요.',
    quote: '이제 헤르페스 공부를 그만해도 됩니다.',
    link: { href: '/contents', label: '일상 관리 칼럼 보기' },
  },
];

export const CHECK_LEVELS = [
  { label: '알아가는 중', title: '이제 하나씩 알아가면 돼요', body: '처음에는 모르는 게 당연해요. 아래 내용부터 천천히 읽어 보세요.' },
  { label: '꽤 알고 있어요', title: '중요한 것을 꽤 알고 있어요', body: '헷갈린 것만 다시 보면 떠도는 말에 덜 흔들릴 수 있어요.' },
  { label: '잘 이해하고 있어요', title: '헤르페스를 잘 이해하고 있어요', body: '기본은 충분해요. 이제 내 몸과 내 생활에 맞추는 일만 남았어요.' },
] as const;

export function isKnown(question: CheckQuestion, answer: CheckAnswer | undefined): boolean {
  return answer === question.answer;
}

export function getCheckResult(answers: readonly (CheckAnswer | undefined)[]) {
  const known = CHECK_QUESTIONS.filter((question, index) => isKnown(question, answers[index]));
  const review = CHECK_QUESTIONS.filter((question, index) => !isKnown(question, answers[index]));
  const share = known.length / CHECK_QUESTIONS.length;
  return { known, review, level: share >= 0.8 ? 2 : share >= 0.5 ? 1 : 0 };
}
