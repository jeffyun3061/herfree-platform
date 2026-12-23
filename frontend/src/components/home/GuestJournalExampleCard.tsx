import { JournalMetricRow, JournalPhotoCard, RelapseProgressBar } from '@/components/journal/JournalPhotoCard';

const EXAMPLE_PROGRESS = {
  title: '무재발 23일째',
  note: '내 최장 기록 41일',
  percent: 56,
  startLabel: '지난 재발 11월 16일',
  endLabel: '최장 기록까지 18일',
};

const EXAMPLE_METRICS = [
  { label: '평균 재발 간격', value: '30', unit: '일' },
  { label: '영양제 복용률', value: '82', unit: '%' },
  { label: '평균 수면', value: '6.8', unit: 'h' },
  { label: '올해 재발', value: '3', unit: '회' },
];

/** 처음 온 사람에게 개인일지가 무엇인지 보여주는 고정 예시 */
export function GuestJournalExampleCard() {
  return (
    <JournalPhotoCard
      top={
        <div>
          <p className="flex items-center justify-between gap-3 text-[13px] font-semibold">
            무료 · 익명
            <span className="rounded-full bg-black/35 px-3 py-1.5 text-[12px] font-medium leading-none">예시 화면</span>
          </p>
          <h1 className="hf-display mt-2 text-[27px] font-extrabold leading-[1.35]">개인 건강일지</h1>
          <p className="mt-1 text-[13.5px] text-white/90">하루 1분 기록으로 내 재발 흐름을 봐요</p>
        </div>
      }
      statusTitle="증상 없음"
      statusDetail="마지막 증상 이후 23일째 · 수면 7h"
    >
      <RelapseProgressBar progress={EXAMPLE_PROGRESS} />
      <div className="mt-4 border-t border-white/[0.14] pt-4">
        <JournalMetricRow metrics={EXAMPLE_METRICS} />
      </div>
    </JournalPhotoCard>
  );
}
