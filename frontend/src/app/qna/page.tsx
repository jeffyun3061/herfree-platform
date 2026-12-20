import { FaqExplorer } from '@/components/faq/FaqExplorer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { FAQ_ENTRIES } from '@/domain/faq/explore';

export default function QnaPage() {
  return (
    <div className="content-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
      <ScreenHeader
        title="자주 묻는 질문"
        subtitle={
          <>
            많이 물어보신 것들을 먼저 모아봤어요 ·{' '}
            <strong className="font-bold text-primary">질문 {FAQ_ENTRIES.length}개</strong>
          </>
        }
      />
      <FaqExplorer />
    </div>
  );
}
