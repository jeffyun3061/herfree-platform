'use client';

import { Suspense } from 'react';
import { ConsultHome } from '@/components/consult/ConsultHome';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ConsultPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <ConsultHome />
    </Suspense>
  );
}
