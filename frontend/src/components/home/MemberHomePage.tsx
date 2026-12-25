'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CommunityNoticeLine } from '@/components/community/CommunityNoticeLine';
import { HomeCheckCard } from '@/components/home/HomeCheckCard';
import { HomeColumnPreview } from '@/components/home/HomeColumnPreview';
import { HomeCommunitySection } from '@/components/home/HomeCommunitySection';
import { HomeDailyQuotes } from '@/components/home/HomeDailyQuotes';
import { HomeFooterLinks } from '@/components/home/HomeFooterLinks';
import { HomeQuestionPills } from '@/components/home/HomeQuestionPills';
import { HomeWeekStrip } from '@/components/home/HomeWeekStrip';
import { JournalDashboardCard, JournalStartCard } from '@/components/journal/JournalDashboardCard';
import { MedicalDisclaimer } from '@/components/layout/MedicalDisclaimer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { useHomeCommunityPosts } from '@/hooks/useHomeCommunityPosts';
import { useHealthDataConsent, useJournalDashboard, useJournalHomeSummary } from '@/hooks/useJournal';
import { usePostList } from '@/hooks/usePosts';

function MemberJournalCard() {
  const router = useRouter();
  const consent = useHealthDataConsent();
  const agreed = consent.data?.agreed === true;
  const dashboard = useJournalDashboard(agreed);
  const summary = useJournalHomeSummary(agreed);

  const recordDaily = () => router.push('/record');
  const error = consent.error ?? dashboard.error;

  if (error) {
    return (
      <div className="space-y-3 border-y border-[#E2DACB] py-4 lg:self-start">
        <ErrorMessage message={error} className="!rounded-hf-m" />
        <Button type="button" variant="secondary" fullWidth className="!rounded-hf-m !bg-transparent !ring-primary !text-primary !shadow-none" onClick={() => void (consent.error ? consent.refetch() : dashboard.refetch())}>
          개인일지 다시 불러오기
        </Button>
      </div>
    );
  }
  if (consent.data && !agreed) return <JournalStartCard needsConsent onStart={recordDaily} />;
  if (!dashboard.data || (summary.isLoading && !summary.data)) {
    return (
      <div
        role="status"
        aria-label="개인일지 불러오는 중"
        className="h-[618px] lg:h-auto lg:min-h-[618px] animate-pulse rounded-hf-l bg-[#DDD5C5]"
      />
    );
  }
  const { todayRecord, lastRelapseDate, relapseFreeDays } = dashboard.data;
  const hasNoRecord = !todayRecord && !lastRelapseDate && relapseFreeDays === 0;
  if (hasNoRecord) return <JournalStartCard needsConsent={false} onStart={recordDaily} />;
  return (
    <div className="flex flex-col gap-4">
      <HomeWeekStrip days={dashboard.data.timelineDays} />
      <div className="lg:grid lg:flex-1">
        <JournalDashboardCard
          dashboard={dashboard.data}
          summary={summary.data}
          onRecordDaily={recordDaily}
          onRecordRelapse={() => router.push('/record?type=relapse')}
        />
      </div>
    </div>
  );
}

export function MemberHomePage() {
  const { user } = useAuth();
  const { boards } = useBoards();
  const noticeBoardId = useMemo(
    () => boards.find((board) => board.boardType === 'NOTICE')?.id ?? null,
    [boards],
  );
  const { postPage: noticePosts, isLoading: noticeLoading } = usePostList(
    noticeBoardId,
    1,
    '',
    'createdAt,desc',
    undefined,
    { enabled: noticeBoardId !== null },
  );
  const { data: posts, isLoading, error } = useHomeCommunityPosts();

  return (
    <div className="mx-auto w-full max-w-app bg-hf-page lg:max-w-none lg:bg-transparent">
      <ScreenHeader className="lg:hidden" />
      <div className="flex flex-col gap-12 px-[var(--hf-page-px)] pb-5 pt-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:p-0">
        <div className="lg:contents">
          <h1 className="mb-3 lg:col-span-2 lg:mb-0 lg:mt-2 break-keep text-[16px] leading-[1.5] text-[#4A514B]">
            {user?.nickname ? (
              <>
                <strong className="font-bold text-[#1E2621]">{user.nickname}</strong>님,{' '}
              </>
            ) : null}
            오늘 컨디션은 어떠세요?
          </h1>
          <div className="lg:flex lg:flex-col lg:self-stretch">
            <div className="lg:grid lg:flex-1">
              <MemberJournalCard />
            </div>
            <CommunityNoticeLine post={noticePosts.content[0] ?? null} isLoading={noticeLoading} />
            <HomeDailyQuotes className="mt-9 lg:mt-5" />
          </div>
        </div>
        <div className="pc-panel lg:self-stretch lg:px-8 lg:pb-8 lg:pt-7">
          <HomeCommunitySection
            audience="member"
            posts={posts ?? []}
            isLoading={isLoading}
            hasError={Boolean(error)}
          />
        </div>
        <HomeCheckCard className="lg:col-span-2" />
        <div className="pc-panel lg:col-span-2 lg:px-8 lg:pb-7 lg:pt-6">
          <HomeQuestionPills />
        </div>
        <div className="lg:col-span-2">
          <div className="pc-panel lg:px-8 lg:pb-3 lg:pt-7">
            <HomeColumnPreview />
          </div>
          <HomeFooterLinks />
          <MedicalDisclaimer
            compact
            className="mt-5 !rounded-hf-m !border-0 !bg-[#F5EFDF] !text-[12px]"
          />
        </div>
      </div>
    </div>
  );
}
