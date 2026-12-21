'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { CloseIcon } from '@/components/ui/ShellIcons';
import type { Post } from '@/domain/post/types';
import {
  formatMonthDay,
  inquiryCategoryLabel,
  inquiryStatusLabel,
  parseInquiryTitle,
} from '@/domain/consult/inquiry';
import { canNavigateBackInApp, navigateBack } from '@/lib/navigateBack';
import { cn } from '@/lib/cn';

/** 앱 안에서 들어온 기록이 있으면 이전 화면으로, 바로 들어왔으면 fallback으로 간다. */
export function useConsultBack(fallbackHref: string) {
  const router = useRouter();
  return () => {
    if (canNavigateBackInApp()) {
      router.back();
      return;
    }
    navigateBack(router, { backHref: fallbackHref });
  };
}

export function ConsultHeader({
  title,
  onBack,
  backLabel,
  icon = 'back',
}: {
  title: string;
  onBack: () => void;
  backLabel: string;
  icon?: 'back' | 'close';
}) {
  return (
    <div className="flex items-center gap-1 px-3 pb-2" style={{ paddingTop: 'var(--hf-page-pt)' }}>
      <button
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        className="flex h-11 w-11 items-center justify-center rounded-full text-[#1E2621] hover:bg-black/[0.04]"
      >
        {icon === 'close' ? <CloseIcon className="h-5 w-5" /> : <ChevronRightIcon className="h-5 w-5 rotate-180" />}
      </button>
      <h1 className="text-[16px] font-bold text-[#1E2621]">{title}</h1>
    </div>
  );
}

export function InquiryStatusBadge({ staffReplied, className }: { staffReplied: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md px-2 py-1 text-[11px] font-bold leading-none',
        staffReplied ? 'bg-[#E4EFE8] text-[#245A47]' : 'bg-[#F6E9D6] text-[#94571C]',
        className,
      )}
    >
      {inquiryStatusLabel(staffReplied)}
    </span>
  );
}

export function InquiryRow({ post, href }: { post: Post; href: string }) {
  const { category, title } = parseInquiryTitle(post.title);
  return (
    <li className="border-t border-[#EFE9DD] first:border-t-0">
      <Link href={href} className="flex min-h-[64px] items-center gap-3 px-4 py-3.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-bold text-[#1E2621]">{title}</span>
          <span className="mt-1 block text-[12px] text-[#6B7268]">
            {inquiryCategoryLabel(category, post.boardType)} · {formatMonthDay(post.createdAt)}
          </span>
        </span>
        <InquiryStatusBadge staffReplied={post.staffReplied} />
      </Link>
    </li>
  );
}

type IconName = 'lock' | 'reply' | 'free' | 'pencil' | 'question' | 'talk' | 'shield';

export function ConsultIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('h-5 w-5', className)}
      aria-hidden
    >
      {name === 'lock' && (
        <>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      )}
      {name === 'reply' && (
        <>
          <path d="M4 5h16v11H9l-5 4z" />
          <path d="M8 9h8M8 12.5h5" />
        </>
      )}
      {name === 'free' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5" />
          <path d="M5 5l14 14" />
        </>
      )}
      {name === 'pencil' && <path d="M15.5 4.5l4 4L9 19H5v-4z" />}
      {name === 'question' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 1.9-2.4 3.4M12 16.8v.1" />
        </>
      )}
      {name === 'talk' && <path d="M5 18.5l1.2-3.3A7 7 0 1 1 9 18z" />}
      {name === 'shield' && <path d="M12 3.5l7 3v5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9v-5z" />}
    </svg>
  );
}
