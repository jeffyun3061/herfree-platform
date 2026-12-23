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
      <ScreenHeader inset="narrow" />
      <div className="hf-dashboard-x flex flex-col gap-12 pb-5 pt-2">
        <div>
          <GuestJournalExampleCard />
          <p className="mt-3 flex min-h-5 items-center gap-2 px-1.5 text-[13px] text-[#5C645A]">
            {memberCount > 0 ? (
              <>
                <span className="h-2 w-2 rounded-full bg-[#4DB891]" aria-hidden />
                {memberCount.toLocaleString('ko-KR')}명이 함께하고 있어요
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
