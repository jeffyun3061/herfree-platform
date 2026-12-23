'use client';

import { forwardRef } from 'react';
import { cn } from '@/lib/cn';

export type AuthFieldNote = { tone: 'ok' | 'muted' | 'error'; text: string } | null;

type AuthFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  /** 칸 안 오른쪽 초록 ✓ */
  ok?: boolean;
  /** 칸 아래 한 줄(확인 결과·오류). error 톤이면 칸 테두리도 빨갛게 바뀐다. */
  note?: AuthFieldNote;
  /** 칸 아래 고정 도움말(note 아래). */
  helper?: React.ReactNode;
  /**
   * 확인 문구 자리를 미리 한 줄 비워 둔다. 칸을 벗어나는 순간(blur) 문구가 생기면서
   * 아래 칸·체크박스가 밀려 누른 곳이 빗나가는 일을 막는다.
   */
  reserveNote?: boolean;
  /** 도움말을 확인 문구보다 위에 둔다(닉네임). */
  helperFirst?: boolean;
};

function CheckBadge() {
  return (
    <span
      className="pointer-events-none absolute right-3.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#2F7D5B] text-white"
      aria-hidden
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

/** 회원가입·소셜 프로필 칸. 라벨 * 표시, 칸 안 ✓, 아래 확인 문구를 한 모양으로 그린다. */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { id, label, required, ok = false, note, helper, reserveNote = false, helperFirst = false, className, ...props },
  ref,
) {
  const noteId = note ? `${id}-note` : undefined;
  const helperId = helper ? `${id}-help` : undefined;
  const describedBy = [noteId, helperId].filter(Boolean).join(' ') || undefined;
  const isError = note?.tone === 'error';
  const helperBlock = helper ? (
    <div id={helperId} className="mt-1.5 break-keep text-[12px] leading-[1.5] text-[#6B7268]">
      {helper}
    </div>
  ) : null;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[13px] font-semibold text-[#3A433D]">
        {label}
        {required ? (
          <span className="ml-0.5 text-[#C0512F]" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          required={required}
          aria-required={required || undefined}
          aria-invalid={isError || undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-[50px] w-full rounded-[14px] border bg-hf-card px-4 text-[15px] text-[#1E2621] outline-none transition placeholder:text-[#A6ABA0] focus:ring-2',
            ok ? 'pr-11' : '',
            isError
              ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
              : ok
                ? 'border-[#2F7D5B]/60 focus:border-[#2F7D5B] focus:ring-[#2F7D5B]/15'
                : 'border-[#E6DECF] focus:border-[#0B3B36] focus:ring-[#0B3B36]/15',
            className,
          )}
          {...props}
        />
        {ok ? <CheckBadge /> : null}
      </div>
      {helperFirst ? helperBlock : null}
      {note ? (
        <p
          id={noteId}
          role={note.tone === 'error' ? 'alert' : undefined}
          className={cn(
            'mt-1.5 min-h-[19px] break-keep text-[12.5px] leading-[1.5]',
            note.tone === 'ok' ? 'text-[#2F7D5B]' : note.tone === 'error' ? 'text-red-600' : 'text-[#6B7268]',
          )}
        >
          {note.text}
        </p>
      ) : reserveNote ? (
        <p className="mt-1.5 min-h-[19px]" aria-hidden />
      ) : null}
      {helperFirst ? null : helperBlock}
    </div>
  );
});
