'use client';

import { GuestJournalExampleCard } from '@/components/home/GuestJournalExampleCard';
import { GuestJournalTryForm } from '@/components/home/GuestJournalTryForm';
import { HomeCheckCard } from '@/components/home/HomeCheckCard';
import { HomeColumnPreview } from '@/components/home/HomeColumnPreview';
import { HomeCommunitySection } from '@/components/home/HomeCommunitySection';
import { HomeDailyQuotes } from '@/components/home/HomeDailyQuotes';
import { HomeFooterLinks } from '@/components/home/HomeFooterLinks';
import { HomeQuestionPills } from '@/components/home/HomeQuestionPills';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { useHomeCommunityPosts } from '@/hooks/useHomeCommunityPosts';
import { useJournalPublicHomeStats } from '@/hooks/useJournal';

export function GuestHomePage() {
  const { data: homeStats } = useJournalPublicHomeStats();
  const { data: posts, isLoading, error } = useHomeCommunityPosts();
  const memberCount = homeStats?.activeMemberCount ?? 0;

  return (
    <div className="mx-auto w-full max-w-app bg-hf-page lg:max-w-none lg:bg-transparent">
      <ScreenHeader className="lg:hidden" />
      <div className="flex flex-col gap-12 px-[var(--hf-page-px)] pb-5 pt-2 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr_auto] lg:gap-6 lg:p-0">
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
        <div className="pc-panel lg:px-8 lg:pb-8 lg:pt-7 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <GuestJournalTryForm />
        </div>
        <HomeDailyQuotes className="lg:col-start-1 lg:row-start-2" />
        <div className="pc-panel lg:px-8 lg:pb-8 lg:pt-7 lg:col-start-1 lg:row-span-2 lg:row-start-3">
          <HomeCommunitySection
            audience="guest"
            posts={posts ?? []}
            isLoading={isLoading}
            hasError={Boolean(error)}
          />
        </div>
        <HomeCheckCard className="lg:col-span-2 lg:row-start-5" />
        <div className="pc-panel lg:col-start-2 lg:row-start-4 lg:px-8 lg:pb-7 lg:pt-6">
          <HomeQuestionPills />
        </div>
        <div className="lg:col-span-2">
          <div className="pc-panel lg:px-8 lg:pb-3 lg:pt-7">
            <HomeColumnPreview />
          </div>
          <HomeFooterLinks />
        </div>
      </div>
    </div>
  );
}
