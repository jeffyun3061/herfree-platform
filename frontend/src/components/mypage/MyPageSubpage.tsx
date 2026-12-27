import { BackButton } from '@/components/ui/BackButton';

/** 안쪽 화면 첫 줄. 비회원 안내 화면도 같이 쓴다. */
export function SubpageTitleRow({ title, backHref }: { title: string; backHref?: string }) {
  return (
    <header className="flex min-h-11 items-center border-b border-[#CCC3B2] pb-2">
      <BackButton backHref={backHref} className="-ml-3 !h-11 !w-11 !text-[#1E2621] hover:!bg-[#F4EEE3]" />
      <h1 className="min-w-0 truncate text-[18px] font-bold text-[#1E2621]">{title}</h1>
    </header>
  );
}

/** 마이페이지 안쪽 화면의 틀. 뒤로 가기와 제목 한 줄, 그 아래 설명. */
export function MyPageSubpage({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      <div className="hf-page-top hf-page-x">
        <SubpageTitleRow title={title} backHref="/mypage" />
        <p className="break-keep pt-4 text-[14px] leading-[1.6] text-[#5C645A]">{description}</p>
        {children}
      </div>
    </div>
  );
}
