import Link from 'next/link';
import { MyPageSection } from '@/components/mypage/MyPageMenu';

type ConsentSectionProps = {
  eyebrow: string;
  title: string;
  status: string;
  agreed: boolean;
  lines: readonly string[];
  policyHref: string;
  message: string | null;
  /** 동의·철회 버튼 */
  children: React.ReactNode;
};

/** 동의 버튼 공통 모양 */
export const CONSENT_BUTTON_CLASS = 'min-h-12 !rounded-hf-m !text-[16px] !font-bold !shadow-none';
export const CONSENT_REVOKE_CLASS = `${CONSENT_BUTTON_CLASS} !bg-transparent !text-[#A23E22] !ring-[#CCC3B2]`;

export function ConsentSection({ eyebrow, title, status, agreed, lines, policyHref, message, children }: ConsentSectionProps) {
  return (
    <MyPageSection
      eyebrow={eyebrow}
      title={title}
      aside={<span className={`shrink-0 text-[14px] font-bold ${agreed ? 'text-[#15695E]' : 'text-[#666D64]'}`}>{status}</span>}
    >
      <div className="break-keep pt-4 [text-wrap:pretty] text-[14px] leading-[1.6] text-[#5C645A]">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <Link href={policyHref} className="inline-flex min-h-11 items-center text-[14px] font-medium text-[#15695E] underline underline-offset-4">
        처리 기준 보기
      </Link>
      <div className="mt-2">{children}</div>
      {message ? <p role="status" className="mt-3 rounded-hf-m bg-[#F4EEE3] px-4 py-3 text-[14px] leading-[1.6] text-[#44534B]">{message}</p> : null}
    </MyPageSection>
  );
}
