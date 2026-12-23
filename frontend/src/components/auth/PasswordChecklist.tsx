import { passwordChecks } from '@/domain/auth/validate';
import { cn } from '@/lib/cn';

/** 비밀번호 조건을 입력하는 동안 바로 보여준다. 기준은 validatePassword와 같다. */
export function PasswordChecklist({ password }: { password: string }) {
  const checks = passwordChecks(password);
  const items = [
    { ok: checks.length, label: '10~24자' },
    { ok: checks.special, label: '특수문자 1개 이상' },
  ];
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="비밀번호 조건">
      {items.map((item) => (
        <li
          key={item.label}
          className={cn('flex items-center gap-1 text-[12.5px]', item.ok ? 'font-semibold text-[#2F7D5B]' : 'text-[#8A9088]')}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {item.label}
          <span className="sr-only">{item.ok ? ' 충족' : ' 미충족'}</span>
        </li>
      ))}
    </ul>
  );
}
