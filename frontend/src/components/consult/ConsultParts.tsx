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
    <div className="hf-page-top hf-page-x">
      <div className="flex min-h-11 items-center border-b border-[#CCC3B2] pb-2">
      <button
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#1E2621] transition-colors hover:bg-[#F4EEE3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        {icon === 'close' ? <CloseIcon className="h-5 w-5" /> : <ChevronRightIcon className="h-5 w-5 rotate-180" />}
      </button>
      <h1 className="min-w-0 truncate text-[18px] font-bold text-[#1E2621]">{title}</h1>
      </div>
    </div>
  );
}

export function InquiryStatusBadge({ staffReplied, className }: { staffReplied: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'shrink-0 text-[12px] font-bold leading-[1.4]',
        staffReplied ? 'text-[#15695E]' : 'text-[#94571C]',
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
    <li className="border-b border-[#E2DACB]">
      <Link href={href} className="group flex min-h-[64px] items-center gap-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-bold leading-[1.45] text-[#1E2621] decoration-1 underline-offset-4 group-hover:underline">{title}</span>
          <span className="mt-1 block text-[12px] text-[#666D64]">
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
