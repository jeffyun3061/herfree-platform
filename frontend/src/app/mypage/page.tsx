'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useMyActivity } from '@/hooks/useMyActivity';
import { useHealthDataConsent, useJournalDashboard, useJournalRecords } from '@/hooks/useJournal';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SOFT_DIALOG_CLASS } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ConsultIcon, HeartIcon, PencilIcon } from '@/components/home/HomeIcons';
import { GuestMyPage } from '@/components/mypage/GuestMyPage';
import { MyPageHero } from '@/components/mypage/MyPageHero';
import { MegaphoneIcon, NotebookIcon, BookmarkIcon, ShieldIcon, UserGearIcon } from '@/components/mypage/MyPageIcons';
import { MyPageMenuRow, MyPageSection } from '@/components/mypage/MyPageMenu';
import { isAdmin, isStaff, canViewDeveloperTools } from '@/domain/user/types';
import { formatMemberDays } from '@/domain/common/format';
import { getErrorMessage } from '@/lib/api/client';

function statText(state: 'loading' | 'off' | 'error' | number): string {
  if (state === 'loading') return '…';
  if (state === 'off' || state === 'error') return '-';
  return String(state);
}

export default function MyPage() {
  const router = useRouter();
  const { isReady, isLoggedIn, user, logout, withdraw } = useAuth();
  const { activity, isLoading: activityLoading, error: activityError } = useMyActivity(isLoggedIn);
  const consent = useHealthDataConsent(isLoggedIn);
  const journalOn = isLoggedIn && consent.data?.agreed === true;
  const dashboard = useJournalDashboard(journalOn);
  const records = useJournalRecords(0, 1, journalOn);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  if (!isReady) return <LoadingSpinner label="마이페이지 불러오는 중…" />;

  if (!isLoggedIn) return <GuestMyPage />;

  const handleWithdraw = async () => {
    setIsWithdrawing(true);
    setWithdrawError(null);
    try {
      await withdraw();
      router.replace('/');
    } catch (err) {
      setWithdrawError(getErrorMessage(err));
    } finally {
      setIsWithdrawing(false);
      setWithdrawOpen(false);
    }
  };

  // 일지 숫자는 건강정보 동의가 확인된 뒤에만 보인다. 동의 전·조회 실패는 0이 아니라 '-'.
  const consentState = consent.isLoading ? 'loading' : consent.error ? 'error' : journalOn ? 'on' : 'off';
  const journalStat = (loading: boolean, error: string | null, value: number | undefined) =>
    consentState !== 'on'
      ? statText(consentState)
      : loading
        ? statText('loading')
        : error || value == null
          ? statText('error')
          : statText(value);
  const relapseFree = journalStat(dashboard.isLoading, dashboard.error, dashboard.data?.relapseFreeDays);
  const recordedDays = journalStat(records.isLoading, records.error, records.data?.totalElements);
  const posts = activityLoading
    ? statText('loading')
    : activityError || !activity
      ? statText('error')
      : statText(activity.totalPosts);
  const journalFailed = consentState === 'error' || (consentState === 'on' && Boolean(dashboard.error || records.error));
  const activityCount = (value: number | undefined) => (activityLoading || activityError ? null : (value ?? null));

  const stats = [
    { label: '무재발', unit: '일', value: relapseFree },
    { label: '기록한 날', unit: '일', value: recordedDays },
    { label: '남긴 글', unit: '개', value: posts },
  ];

  return (
    <>
      <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
        <ScreenHeader title="마이페이지" titleClassName="!text-[32px] !font-bold" />
        <div className="hf-page-x flex flex-col gap-9 pt-4 lg:grid lg:grid-cols-2 lg:gap-x-14 lg:gap-y-10 lg:pt-6">
          <MyPageHero
            avatar="🌙"
            title={user?.nickname ?? '헤르프리'}
            subtitle={activityLoading ? '활동 정보 확인 중' : formatMemberDays(activity?.memberSince)}
          >
            <dl className="grid grid-cols-3 border-t border-white/[0.14] pt-4" aria-label="내 숫자">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse items-center text-center">
                  <dt className="mt-1.5 text-[12px] text-white/75">{stat.label}</dt>
                  <dd className="text-[24px] font-bold leading-none">
                    {stat.value}
                    {/^\d+$/.test(stat.value) ? <span className="ml-0.5 text-[14px] font-medium text-white/75">{stat.unit}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            {consentState === 'off' || journalFailed || posts === '-' ? (
              <div className="mt-4 border-t border-white/[0.14] pt-2 text-center text-[14px] text-white/90">
                {consentState === 'off' ? (
                  <Link href="/mypage/consent" className="flex min-h-11 items-center justify-center text-[#F0C778] underline underline-offset-4">
                    개인일지에 동의하면 기록 숫자가 보여요
                  </Link>
                ) : null}
                {journalFailed ? <p className="py-1">일지 숫자를 불러오지 못했어요</p> : null}
                {posts === '-' ? <p className="py-1">남긴 글 수를 불러오지 못했어요</p> : null}
              </div>
            ) : null}
          </MyPageHero>

          <MyPageSection title="내 활동">
            <MyPageMenuRow href="/mypage/posts" icon={<PencilIcon className="h-5 w-5" />} label="내가 쓴 글" count={activityCount(activity?.totalPosts)} />
            <MyPageMenuRow href="/mypage/received-reactions" icon={<HeartIcon className="h-5 w-5" />} label="받은 공감" count={activityCount(activity?.receivedReactions)} />
            <MyPageMenuRow href="/mypage/bookmarks" icon={<BookmarkIcon />} label="스크랩한 글" count={activityCount(activity?.bookmarkCount)} />
            <MyPageMenuRow href="/journal" icon={<NotebookIcon />} label="내 일지 모아보기" sub="달력 · 요약" />
          </MyPageSection>

          <MyPageSection title="설정">
            <MyPageMenuRow href="/mypage/account" icon={<UserGearIcon />} label="회원정보 수정" sub="닉네임 · 비밀번호" />
            <MyPageMenuRow href="/mypage/consent" icon={<ShieldIcon />} label="개인정보 · 동의 관리" sub="건강정보 처리 · 통계 활용" />
          </MyPageSection>

          <MyPageSection title="도움">
            <MyPageMenuRow href="/notice" icon={<MegaphoneIcon />} label="공지사항" />
            <MyPageMenuRow href="/consult" icon={<ConsultIcon className="h-5 w-5" />} label="상담문의" sub="서비스 이용 · 운영 문의" />
          </MyPageSection>

          {canViewDeveloperTools(user?.role) && (
            <MyPageSection title="개발">
              <MyPageMenuRow icon="🔧" label="개발자 진단" sub="서버·DB·요청 로그" href="/admin?tab=developer" />
            </MyPageSection>
          )}
          {isStaff(user?.role) && (
            <MyPageSection title="운영" wide>
              <MyPageMenuRow icon="📊" label="운영 대시보드" sub="오늘 운영 지표" href="/admin?tab=dashboard" />
              <MyPageMenuRow icon="🚨" label="신고·숨김 관리" sub="신고 접수 확인" href="/admin?tab=reports" />
              <MyPageMenuRow icon="🛡️" label="회원 제재 관리" sub="닉네임·이용 제한" href="/admin?tab=users" />
              {isAdmin(user?.role) && (
                <>
                  <MyPageMenuRow icon="📢" label="공지사항 관리" sub="공지 등록" href="/admin?tab=notices" />
                  <MyPageMenuRow icon="📝" label="칼럼 관리" sub="칼럼 등록·수정" href="/admin?tab=contents" />
                  <MyPageMenuRow icon="🎬" label="영상 관리" sub="영상 링크 관리" href="/admin?tab=videos" />
                </>
              )}
            </MyPageSection>
          )}

          <div className="lg:col-span-2">
            <nav className="flex flex-wrap justify-center" aria-label="약관과 계정">
              <Link href="/terms" className="flex min-h-11 items-center px-3 text-[14px] text-[#5C645A] hover:text-[#2B332E]">
                이용약관
              </Link>
              <Link href="/privacy" className="flex min-h-11 items-center px-3 text-[14px] text-[#5C645A] hover:text-[#2B332E]">
                개인정보처리방침
              </Link>
              <button
                type="button"
                className="flex min-h-11 items-center px-3 text-[14px] text-[#5C645A] hover:text-[#2B332E]"
                onClick={() => {
                  void (async () => {
                    await logout();
                    router.replace('/');
                  })();
                }}
              >
                로그아웃
              </button>
            </nav>

            {withdrawError && (
              <div className="mt-2">
                <ErrorMessage message={withdrawError} className="!rounded-hf-m" />
              </div>
            )}

            <p className="text-center">
              <button
                type="button"
                className="min-h-11 px-3 text-[12px] text-[#666D64] hover:text-[#2B332E]"
                onClick={() => setWithdrawOpen(true)}
              >
                회원탈퇴
              </button>
            </p>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={withdrawOpen}
        className={SOFT_DIALOG_CLASS}
        title="회원 탈퇴"
        message={'정말 탈퇴하시겠습니까?\n작성한 글은 익명 처리되며, 계정은 복구할 수 없습니다.'}
        confirmLabel="탈퇴하기"
        variant="danger"
        isLoading={isWithdrawing}
        onConfirm={() => void handleWithdraw()}
        onClose={() => setWithdrawOpen(false)}
      />
    </>
  );
}
