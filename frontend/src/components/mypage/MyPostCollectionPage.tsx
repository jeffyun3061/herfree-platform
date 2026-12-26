'use client';

import { LoggedOutFeaturePrompt } from '@/components/auth/LoggedOutFeaturePrompt';
import { Pagination, PLAIN_PAGINATION_CLASS } from '@/components/common/Pagination';
import { CommunityPostRow, CommunityPostRowSkeleton } from '@/components/community/CommunityPostRow';
import { MyPageSubpage } from '@/components/mypage/MyPageSubpage';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';
import { useMyPosts, type MyPostCollection } from '@/hooks/useMyPosts';
import { useStaffAnswers } from '@/hooks/useStaffAnswers';

type MyPostCollectionPageProps = {
  collection: MyPostCollection;
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyDescription: string;
  pathname: string;
};

export function MyPostCollectionPage({
  collection,
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  pathname,
}: MyPostCollectionPageProps) {
  const { isReady, isLoggedIn } = useAuth();
  const { postPage, page, setPage, isLoading, error } = useMyPosts(
    isReady && isLoggedIn,
    collection,
    10,
  );
  const answers = useStaffAnswers(postPage.content, isReady && isLoggedIn);

  if (!isReady) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center">
        <LoadingSpinner label={`${title} 불러오는 중…`} />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoggedOutFeaturePrompt
        title={title}
        subtitle={subtitle}
        body="로그인하면 내 활동을 안전하게 확인할 수 있어요"
        signupFrom={pathname}
        backHref="/mypage"
      />
    );
  }

  return (
    <MyPageSubpage title={title} description={subtitle}>
      <div className="pt-2">
        {isLoading ? (
          <div role="status" aria-label={`${title} 불러오는 중`}>
            {[0, 1, 2].map((key) => (
              <CommunityPostRowSkeleton key={key} />
            ))}
          </div>
        ) : error ? (
          <ErrorMessage message={error} className="mt-3 !rounded-hf-m" />
        ) : postPage.content.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <>
            <ul className="[&>li]:border-b [&>li]:border-[#E2DACB] [&>li:last-child]:border-b-0">
              {postPage.content.map((post) => (
                <li key={post.id}>
                  <CommunityPostRow post={post} audience="member" answer={answers[post.id]} />
                </li>
              ))}
            </ul>
            <div className={PLAIN_PAGINATION_CLASS}>
              <Pagination page={page} totalPages={postPage.totalPages} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>
    </MyPageSubpage>
  );
}
