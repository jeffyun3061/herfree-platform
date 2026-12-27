'use client';

import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { CalendarIcon, PencilIcon } from '@/components/home/HomeIcons';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { MyPageHero } from '@/components/mypage/MyPageHero';
import { MyPageSection } from '@/components/mypage/MyPageMenu';
import { BookmarkIcon, SproutIcon } from '@/components/mypage/MyPageIcons';

const BENEFITS = [
  { icon: <CalendarIcon className="h-5 w-5" />, label: '무재발 일수 · 내 일지 요약', where: '개인일지' },
  { icon: <PencilIcon className="h-5 w-5" />, label: '내가 쓴 글 · 받은 공감', where: '커뮤니티' },
  { icon: <BookmarkIcon className="h-5 w-5" />, label: '스크랩한 칼럼 · 글', where: '나중에 보기' },
];

const FOOTER_LINKS = [
  { href: '/notice', label: '공지사항' },
  { href: '/consult', label: '상담문의' },
  { href: '/terms', label: '이용약관' },
];

/** 비회원 마이페이지: 가입하면 무엇이 모이는지 보여 주고 가입·로그인으로 보낸다. */
export function GuestMyPage() {
  const from = encodeURIComponent('/mypage');
  return (
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      <ScreenHeader title="마이페이지" titleClassName="!text-[32px] !font-bold" />
      <div className="hf-page-x flex flex-col gap-9 pt-4 lg:grid lg:grid-cols-2 lg:gap-x-14 lg:pt-6">
        <MyPageHero
          avatar={<SproutIcon className="h-7 w-7" />}
          title="헤르프리에 오신 걸 환영해요"
          subtitle="익명 · 무료 · 나만 보는 기록"
        >
          <div className="grid grid-cols-2 gap-2 pt-1">
            <AuthEntryLink
              href={`/signup?from=${from}`}
              className="flex min-h-12 items-center justify-center rounded-hf-m bg-hf-page px-2 text-[16px] font-bold text-primary transition-opacity hover:opacity-90 max-[359px]:text-[14px]"
            >
              무료로 회원가입
            </AuthEntryLink>
            <AuthEntryLink
              href={`/login?from=${from}`}
              className="flex min-h-12 items-center justify-center rounded-hf-m border border-white/40 px-2 text-[16px] font-bold text-white transition-colors hover:bg-white/10 max-[359px]:text-[14px]"
            >
              로그인
            </AuthEntryLink>
          </div>
          <p className="mt-3 break-keep text-center [text-wrap:balance] text-[12px] leading-[1.6] text-white/75">
            카카오·네이버·구글 계정은 로그인 화면에서 바로 시작할 수 있어요
          </p>
        </MyPageHero>

        <MyPageSection title="가입하면 여기에 모여요">
          <ul>
            {BENEFITS.map((item) => (
              <li key={item.label} className="flex min-h-14 items-center gap-3.5 border-b border-[#E2DACB] py-3.5">
                <span className="shrink-0 text-[#15695E]" aria-hidden>{item.icon}</span>
                <span className="min-w-0 flex-1 break-keep text-[16px] text-[#1E2621]">{item.label}</span>
                <span className="shrink-0 text-[12px] text-[#666D64]">{item.where}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[14px] text-[#5C645A]">가입은 이메일로, 활동은 닉네임으로 해요.</p>
        </MyPageSection>

        <nav className="flex justify-center gap-1 lg:col-span-2" aria-label="도움 링크">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 items-center px-3 text-[14px] text-[#5C645A] hover:text-[#1E2621]">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
