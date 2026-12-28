'use client';

import { GuestHomePage } from '@/components/home/GuestHomePage';
import { MemberHomePage } from '@/components/home/MemberHomePage';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const { user, isReady } = useAuth();

  if (!user) return <GuestHomePage isChecking={!isReady} />;
  // 계정이 바뀌면 앞사람의 기록이 화면에 남지 않도록 새로 그린다.
  return <MemberHomePage key={user.userId} />;
}
