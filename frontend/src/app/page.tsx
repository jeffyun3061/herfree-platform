'use client';

import { GuestHomePage } from '@/components/home/GuestHomePage';
import { MemberHomePage } from '@/components/home/MemberHomePage';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const { isLoggedIn, isReady } = useAuth();

  if (!isReady || !isLoggedIn) return <GuestHomePage />;
  return <MemberHomePage />;
}
