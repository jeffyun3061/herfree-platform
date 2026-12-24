'use client';

import { GuestJournalExampleCard } from '@/components/home/GuestJournalExampleCard';
import { GuestJournalTryForm } from '@/components/home/GuestJournalTryForm';
import { HomeColumnPreview } from '@/components/home/HomeColumnPreview';
import { HomeCommunitySection } from '@/components/home/HomeCommunitySection';
import { HomeFooterLinks } from '@/components/home/HomeFooterLinks';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { useHomeCommunityPosts } from '@/hooks/useHomeCommunityPosts';
import { useJournalPublicHomeStats } from '@/hooks/useJournal';

export function GuestHomePage() {
  const { data: homeStats } = useJournalPublicHomeStats();
  const { data: posts, isLoading, error } = useHomeCommunityPosts();
  const memberCount = homeStats?.activeMemberCount ?? 0;

  return (
    <div className="mx-auto w-full max-w-app bg-hf-page">
      <ScreenHeader />
      <div className="flex flex-col gap-12 px-[var(--hf-page-px)] pb-5 pt-2">
        <div>
          <GuestJournalExampleCard />
          <p className="mt-3 min-h-5 text-[14px] text-[#5C645A]">
            {memberCount > 0 ? (
              <>
                <strong className="font-bold text-primary">{memberCount.toLocaleString('ko-KR')}명</strong>이 함께하고 있어요
              </>
            ) : null}
          </p>
        </div>
        <GuestJournalTryForm />
        <HomeCommunitySection
          audience="guest"
          posts={posts ?? []}
          isLoading={isLoading}
          hasError={Boolean(error)}
        />
        <div>
          <HomeColumnPreview />
          <HomeFooterLinks />
        </div>
      </div>
    </div>
  );
}
