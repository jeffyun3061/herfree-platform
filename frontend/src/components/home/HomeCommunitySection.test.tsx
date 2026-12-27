import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeCommunitySection } from '@/components/home/HomeCommunitySection';
import type { Post } from '@/domain/post/types';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const post: Post = {
  id: 7, boardId: 1, boardName: '자유게시판', boardType: 'FREE', title: '처방 질문', contentPreview: '본문 일부',
  authorNickname: '닉네임', viewCount: 0, commentCount: 2, createdAt: '2025-12-06T03:00:00Z', isMyPost: false,
  readable: true, staffReplied: true,
};

describe('HomeCommunitySection', () => {
  it('비회원은 제목만 보고, 누르면 로그인으로 간다', () => {
    render(<HomeCommunitySection audience="guest" posts={[post]} isLoading={false} />);
    expect(screen.getByRole('link', { name: /처방 질문/ })).toHaveAttribute(
      'href', '/login?from=%2Fcommunity%2Fposts%2F7',
    );
    expect(screen.getByText('헤르프리가 답했어요')).toBeInTheDocument();
    expect(screen.queryByText('본문 일부')).not.toBeInTheDocument();
    expect(screen.queryByText('닉네임')).not.toBeInTheDocument();
  });

  it('회원은 글로 바로 가고, 조회 실패를 글 없음으로 보이지 않는다', () => {
    const { rerender } = render(<HomeCommunitySection audience="member" posts={[post]} isLoading={false} />);
    expect(screen.getByRole('link', { name: /처방 질문/ })).toHaveAttribute('href', '/community/posts/7');
    expect(screen.getByText('본문 일부')).toBeInTheDocument();
    rerender(<HomeCommunitySection audience="member" posts={[]} isLoading={false} hasError />);
    expect(screen.getByText(/불러오지 못했어요/)).toBeInTheDocument();
  });
});
