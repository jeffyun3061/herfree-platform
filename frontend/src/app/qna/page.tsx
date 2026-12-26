import { FaqExplorer } from '@/components/faq/FaqExplorer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';

export default function QnaPage() {
  return (
    <div className="content-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      <ScreenHeader title="자주 묻는 질문" titleClassName="!text-[32px] !font-bold" />
      <FaqExplorer />
    </div>
  );
}
