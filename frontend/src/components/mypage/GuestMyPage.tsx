'use client';

import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { CalendarIcon, PencilIcon } from '@/components/home/HomeIcons';
import { MyPageHero } from '@/components/mypage/MyPageHero';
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
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px] lg:pb-10">
      <MyPageHero
        avatar={<SproutIcon className="h-7 w-7" />}
        title="헤르프리에 오신 걸 환영해요"
        subtitle="익명 · 무료 · 나만 보는 기록"
      />

      <div className="hf-page-x">
        <section className="hf-card mt-4 px-5 py-5" aria-labelledby="guest-mypage-benefits">
          <h2 id="guest-mypage-benefits" className="text-[15px] font-bold text-[#1E2621]">
            가입하면 여기에 모여요
          </h2>
          <p className="mt-1 text-[12.5px] text-[#6B7268]">가입은 이메일로, 활동은 닉네임으로 해요.</p>
          <ul className="mt-3">
            {BENEFITS.map((item) => (
              <li key={item.label} className="flex items-center gap-3 border-t border-[#F2ECE1] py-3 first:border-t-0">
                <span className="text-[#1E2621]">{item.icon}</span>
                <span className="min-w-0 flex-1 text-[13.5px] text-[#2B332E]">{item.label}</span>
                <span className="shrink-0 text-[11.5px] text-[#6B7268]">{item.where}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <AuthEntryLink
            href={`/signup?from=${from}`}
            className="flex min-h-[50px] items-center justify-center rounded-[14px] bg-[#0B3B36] px-3 text-[14.5px] font-bold text-white"
          >
            무료로 회원가입
          </AuthEntryLink>
          <AuthEntryLink
            href={`/login?from=${from}`}
            className="flex min-h-[50px] items-center justify-center rounded-[14px] border border-[#D9D0C0] bg-hf-card px-3 text-[14.5px] font-bold text-[#0B3B36]"
          >
            로그인
          </AuthEntryLink>
        </div>
        <p className="mt-3 text-center text-[12px] leading-[1.6] text-[#6B7268]">
          카카오·네이버·구글 계정은 로그인 화면에서 바로 시작할 수 있어요
        </p>

        <nav className="mt-4 flex justify-center gap-1" aria-label="도움 링크">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-9 items-center px-2.5 text-[12px] text-[#6B7268] hover:text-[#2B332E]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
