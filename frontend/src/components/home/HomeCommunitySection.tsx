'use client';

import Link from 'next/link';
import { CommunityPostRow, CommunityPostRowSkeleton, type CommunityAudience } from '@/components/community/CommunityPostRow';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import type { Post } from '@/domain/post/types';
import { useStaffAnswers } from '@/hooks/useStaffAnswers';

type HomeCommunitySectionProps = {
  audience: CommunityAudience;
  posts: Post[];
  isLoading: boolean;
  hasError?: boolean;
};

export function HomeCommunitySection({ audience, posts, isLoading, hasError = false }: HomeCommunitySectionProps) {
  const isGuest = audience === 'guest';
  const answers = useStaffAnswers(posts, !isGuest);

  return (
    <section aria-label="커뮤니티">
      <HomeSectionHeading title="커뮤니티" href="/community" />
      {isLoading ? (
        <div role="status" aria-label="커뮤니티 불러오는 중">
          {[0, 1, 2, 3].map((key) => <CommunityPostRowSkeleton key={key} />)}
        </div>
      ) : posts.length === 0 ? (
        <p className="border-b border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">
          {hasError ? '글을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 글이 없어요.'}
        </p>
      ) : (
        <ul className="[&>li]:border-b [&>li]:border-[#E2DACB]">
          {posts.map((post) => (
            <li key={post.id}>
              <CommunityPostRow post={post} audience={audience} answer={answers[post.id]} compact />
            </li>
          ))}
        </ul>
      )}
      <Link
        href={isGuest ? '/login?from=%2Fcommunity' : '/community/write'}
        className="mt-4 flex h-12 items-center justify-center rounded-hf-m border border-primary text-[14px] font-bold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {isGuest ? '로그인하고 글 읽기' : '내 이야기 남기기'}
      </Link>
    </section>
  );
}
