'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useMyActivity } from '@/hooks/useMyActivity';
import { useHealthDataConsent, useJournalDashboard, useJournalRecords } from '@/hooks/useJournal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ConsultIcon, HeartIcon, PencilIcon } from '@/components/home/HomeIcons';
import { GuestMyPage } from '@/components/mypage/GuestMyPage';
import { MyPageHero } from '@/components/mypage/MyPageHero';
import { MegaphoneIcon, NotebookIcon, BookmarkIcon, ShieldIcon, UserGearIcon } from '@/components/mypage/MyPageIcons';
import { MyPageMenuGroup, MyPageMenuRow } from '@/components/mypage/MyPageMenu';
import { isAdmin, isStaff, canViewDeveloperTools } from '@/domain/user/types';
import { formatMemberDays } from '@/domain/common/format';
import { getErrorMessage } from '@/lib/api/client';

/** 운영자·개발자 전용 메뉴. 회원 메뉴와 섞이지 않게 아래에 따로 둔다(기존 그대로). */
function StaffMenuRow({ href, icon, label, sub }: { href: string; icon: string; label: string; sub: string }) {
  return (
    <Link href={href} className="mypage-menu-row transition-colors hover:bg-[#FBF7EE]">
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[16px]" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-semibold text-[#15201D]">{label}</span>
          <span className="mt-0.5 block truncate text-[11.5px] text-[#6B7268]">{sub}</span>
        </span>
      </span>
      <span className="text-[#B4B8AE]" aria-hidden>
        ›
      </span>
    </Link>
  );
}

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
      <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px] lg:pb-10">
        <MyPageHero
          avatar="🌙"
          title={user?.nickname ?? '헤르프리'}
          subtitle={activityLoading ? '활동 정보 확인 중' : formatMemberDays(activity?.memberSince)}
        />

        <div className="hf-page-x">
          <section className="hf-card mt-4 px-2.5 py-[18px]" aria-label="내 숫자">
            <dl className="grid grid-cols-3">
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className={`flex flex-col-reverse items-center text-center ${index > 0 ? 'border-l border-[#F0EADF]' : ''}`}
                >
                  <dt className="mt-1 text-[11.5px] text-[#6B7268]">{stat.label}</dt>
                  <dd className="hf-display text-[24px] font-bold leading-none text-[#0B3B36]">
                    {stat.value}
                    {/^\d+$/.test(stat.value) ? <span className="ml-0.5 text-[15px]">{stat.unit}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            {consentState === 'off' || journalFailed || posts === '-' ? (
              <div className="mt-3 space-y-1 border-t border-[#F2ECE1] pt-2.5 text-center text-[12px] text-[#6B7268]">
                {consentState === 'off' ? (
                  <p>
                    <Link href="/mypage/consent" className="underline underline-offset-2">
                      개인일지에 동의하면 기록 숫자가 보여요
                    </Link>
                  </p>
                ) : null}
                {journalFailed ? <p>일지 숫자를 불러오지 못했어요</p> : null}
                {posts === '-' ? <p>남긴 글 수를 불러오지 못했어요</p> : null}
              </div>
            ) : null}
          </section>

          <MyPageMenuGroup label="내 활동">
            <MyPageMenuRow href="/mypage/posts" icon={<PencilIcon className="h-5 w-5" />} label="내가 쓴 글" count={activityCount(activity?.totalPosts)} />
            <MyPageMenuRow href="/mypage/received-reactions" icon={<HeartIcon className="h-5 w-5" />} label="받은 공감" count={activityCount(activity?.receivedReactions)} />
            <MyPageMenuRow href="/mypage/bookmarks" icon={<BookmarkIcon />} label="스크랩한 글" count={activityCount(activity?.bookmarkCount)} />
            <MyPageMenuRow href="/journal" icon={<NotebookIcon />} label="내 일지 모아보기" sub="달력 · 요약" />
          </MyPageMenuGroup>

          <MyPageMenuGroup label="설정">
            <MyPageMenuRow href="/mypage/account" icon={<UserGearIcon />} label="회원정보 수정" sub="닉네임 · 비밀번호" />
            <MyPageMenuRow href="/mypage/consent" icon={<ShieldIcon />} label="개인정보 · 동의 관리" sub="건강정보 처리 · 통계 활용" />
          </MyPageMenuGroup>

          <MyPageMenuGroup label="도움">
            <MyPageMenuRow href="/notice" icon={<MegaphoneIcon />} label="공지사항" />
            <MyPageMenuRow href="/consult" icon={<ConsultIcon className="h-5 w-5" />} label="상담문의" sub="서비스 이용 · 운영 문의" />
          </MyPageMenuGroup>

          {canViewDeveloperTools(user?.role) && (
            <MyPageMenuGroup label="개발">
              <StaffMenuRow icon="🔧" label="개발자 진단" sub="서버·DB·요청 로그" href="/admin?tab=developer" />
            </MyPageMenuGroup>
          )}
          {isStaff(user?.role) && (
            <MyPageMenuGroup label="운영">
              <StaffMenuRow icon="📊" label="운영 대시보드" sub="오늘 운영 지표" href="/admin?tab=dashboard" />
              <StaffMenuRow icon="🚨" label="신고·숨김 관리" sub="신고 접수 확인" href="/admin?tab=reports" />
              <StaffMenuRow icon="🛡️" label="회원 제재 관리" sub="닉네임·이용 제한" href="/admin?tab=users" />
              {isAdmin(user?.role) && (
                <>
                  <StaffMenuRow icon="📢" label="공지사항 관리" sub="공지 등록" href="/admin?tab=notices" />
                  <StaffMenuRow icon="📝" label="칼럼 관리" sub="칼럼 등록·수정" href="/admin?tab=contents" />
                  <StaffMenuRow icon="🎬" label="영상 관리" sub="영상 링크 관리" href="/admin?tab=videos" />
                </>
              )}
            </MyPageMenuGroup>
          )}

          <nav className="mt-6 flex flex-wrap justify-center" aria-label="약관과 계정">
            <Link href="/terms" className="flex min-h-9 items-center px-2.5 text-[12px] text-[#6B7268] hover:text-[#2B332E]">
              이용약관
            </Link>
            <Link href="/privacy" className="flex min-h-9 items-center px-2.5 text-[12px] text-[#6B7268] hover:text-[#2B332E]">
              개인정보처리방침
            </Link>
            <button
              type="button"
              className="flex min-h-9 items-center px-2.5 text-[12px] text-[#6B7268] hover:text-[#2B332E]"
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
              <ErrorMessage message={withdrawError} />
            </div>
          )}

          <p className="text-center">
            <button
              type="button"
              className="min-h-8 px-2.5 text-[11px] text-[#6B7268] hover:text-[#2B332E]"
              onClick={() => setWithdrawOpen(true)}
            >
              회원탈퇴
            </button>
          </p>
        </div>
      </div>

      <ConfirmModal
        open={withdrawOpen}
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
