'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { canWriteContent, isAdmin } from '@/domain/user/types';
import { CommunityFab } from '@/components/community/CommunityFab';

type AdminPublishProps = {
  tab: 'contents' | 'videos' | 'notices';
  label: string;
};

function canPublishTab(tab: AdminPublishProps['tab'], role: Parameters<typeof canWriteContent>[0]): boolean {
  if (tab === 'contents') return canWriteContent(role);
  return isAdmin(role);
}

export function AdminPublishLink({ tab, label }: AdminPublishProps) {
  const { user } = useAuth();

  if (!canPublishTab(tab, user?.role)) return null;

  return (
    <Link
      href={`/admin?tab=${tab}`}
      className="inline-flex min-h-11 items-center rounded-hf-m border border-primary px-4 text-[14px] font-bold text-primary transition-colors hover:bg-primary hover:text-white"
    >
      {label}
    </Link>
  );
}

/** 모바일: 커뮤니티 글쓰기 FAB와 동일 위치 */
export function AdminPublishFab({ tab, label }: AdminPublishProps) {
  const { user } = useAuth();

  if (!canPublishTab(tab, user?.role)) return null;

  return <CommunityFab href={`/admin?tab=${tab}`} ariaLabel={label} />;
}
