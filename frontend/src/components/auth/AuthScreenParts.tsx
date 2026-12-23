import { cn } from '@/lib/cn';

type AuthNoticeProps = {
  tone: 'green' | 'amber';
  children: React.ReactNode;
};

/** 로그인·가입 화면 맨 윗줄 안내. 초록은 넘어온 이유, 앰버는 세션 만료·가입 완료 같은 상태 알림. */
export function AuthNotice({ tone, children }: AuthNoticeProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-[14px] px-4 py-3 text-[13px] leading-[1.55]',
        tone === 'green'
          ? 'bg-[#E4EFE8] text-[#245A47]'
          : 'border border-amber-200 bg-amber-50 text-amber-900',
      )}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="mt-[1px] shrink-0" aria-hidden>
        {tone === 'green' ? (
          <>
            <path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4Z" />
            <path d="M9 4v16M12 8h3" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </>
        )}
      </svg>
      <p className="min-w-0 break-keep">{children}</p>
    </div>
  );
}

function PersonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

const TRUST_ITEMS = [
  { icon: PersonIcon, text: '커뮤니티엔\n닉네임만 보여요' },
  { icon: LockIcon, text: '개인일지는\n나만 봐요' },
];

/**
 * 로그인 안심 문구. 시안의 세 번째("카톡·네이버 친구에게 알려지지 않아요")는
 * 카카오·네이버 콘솔 동의 항목을 확인한 뒤에 넣는다(개발자 확인 요청).
 */
export function AuthTrustCards({ className }: { className?: string }) {
  return (
    <ul className={cn('grid grid-cols-2 gap-2', className)} aria-label="헤르프리 이용 안내">
      {TRUST_ITEMS.map(({ icon: Icon, text }) => (
        <li
          key={text}
          className="flex flex-col items-center gap-1.5 rounded-[14px] border border-[#ECE5D8] bg-hf-card px-2 py-3.5 text-center text-[12.5px] font-medium leading-[1.45] text-[#3A433D]"
        >
          <span className="text-[#0B3B36]">
            <Icon />
          </span>
          <span className="whitespace-pre-line">{text}</span>
        </li>
      ))}
    </ul>
  );
}
