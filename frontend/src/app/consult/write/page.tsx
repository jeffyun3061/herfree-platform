'use client';

import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ConsultWriteGate } from '@/components/consult/ConsultWriteGate';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';

function KeyedGate() {
  const { user } = useAuth();
  // 계정이 바뀌면 이전 회원의 글을 남기지 않도록 새로 만든다
  return <ConsultWriteGate key={user?.userId ?? 'guest'} />;
}

export default function ConsultWritePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <RequireAuth>
        <KeyedGate />
      </RequireAuth>
    </Suspense>
  );
}
