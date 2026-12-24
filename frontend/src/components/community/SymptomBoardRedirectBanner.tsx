'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export function SymptomBoardRedirectBanner() {
  return (
    <div className="rounded-hf-m bg-[#E9F1EC] px-4 py-4">
      <p className="text-[14px] font-bold text-[#1E2621]">증상 기록방은 경험 나누기용이에요</p>
      <p className="mt-1 break-keep text-[14px] leading-[1.6] text-[#44534B]">
        매일의 재발·수면·스트레스 패턴을 혼자 관리하려면 개인 일지가 더 적합합니다. 비공개로
        기록하고 패턴을 확인해 보세요.
      </p>
      <Link href="/journal" className="mt-3 inline-block">
        <Button size="sm" variant="secondary" className="min-h-11 !rounded-hf-m">개인 일지로 이동</Button>
      </Link>
    </div>
  );
}
