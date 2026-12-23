'use client';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { ConsultDetail } from '@/components/consult/ConsultDetail';
import { useAuth } from '@/hooks/useAuth';

function KeyedDetail() {
  const { user } = useAuth();
  // 계정이 바뀌면 이전 회원의 문의·답변을 남기지 않도록 새로 만든다
  return <ConsultDetail key={user?.userId ?? 'guest'} />;
}

export default function ConsultDetailPage() {
  return (
    <RequireAuth>
      <KeyedDetail />
    </RequireAuth>
  );
}
