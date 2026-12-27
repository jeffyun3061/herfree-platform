'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

type HealthDataConsentGateProps = {
  isUpdating: boolean;
  error?: string | null;
  /** statistics: 건강정보 통계 활용(선택)에 체크했는지 */
  onAgree: (statistics: boolean) => Promise<void>;
};

export function HealthDataConsentGate({ isUpdating, error, onAgree }: HealthDataConsentGateProps) {
  const [statistics, setStatistics] = useState(false);
  return (
    <section className="mx-auto max-w-app break-keep lg:mx-0 lg:max-w-[600px]">
      <h2 className="hf-display text-[20px] font-bold leading-[1.4] text-[#1E2621]">개인일지 이용 동의가 필요해요</h2>
      <p className="mt-2 text-sm leading-6 text-[#5C645A]">
        개인일지에는 증상·투약·수면·스트레스·메모 등 건강 관련 정보가 저장될 수 있습니다.
        아래 내용을 확인하고 동의하면 본인 전용 개인일지를 이용할 수 있습니다.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-[14px] leading-[1.6] text-[#5C645A]">
        <li>개인일지는 로그인한 본인 계정에서만 조회됩니다.</li>
        <li>자유입력 메모는 AES-GCM으로 암호화됩니다.</li>
        <li>동의를 철회하면 개인일지 기록은 삭제되고 개인일지 API가 차단됩니다.</li>
        <li>건강정보 통계 활용은 별도 선택 동의이며 기본 기능과 분리됩니다.</li>
      </ul>
      <p className="mt-3 text-[14px] leading-[1.6] text-[#5C645A]">
        <Link href="/privacy#health-data" className="underline underline-offset-2">
          개인정보처리방침의 건강정보 처리 항목을 확인하세요.
        </Link>
      </p>
      <label className="mt-4 flex items-start gap-3 rounded-hf-m border border-[#CCC3B2] bg-hf-card px-4 py-3.5 text-[14px] text-[#1E2621]">
        <input
          type="checkbox"
          checked={statistics}
          disabled={isUpdating}
          onChange={(e) => setStatistics(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#0B3B36]"
        />
        <span>
          <span className="font-bold text-[#8A9088]">선택</span>{' '}
          <Link href="/privacy#health-statistics" target="_blank" rel="noopener" className="underline underline-offset-2">
            건강정보 통계 활용
          </Link>
          에 동의해요.
          <span className="mt-1 block text-[12px] leading-[1.6] text-[#6B7268]">
            증상·투약·수면·스트레스 선택값을 통계·서비스 개선에 활용합니다.
            메모와 게시글 내용은 제외하며, 동의는 철회 또는 탈퇴까지 유효합니다.
            거부해도 개인일지를 포함한 기본 기능을 이용할 수 있고, 마이페이지의 개인정보 · 동의 관리에서 언제든 바꿀 수 있습니다.
          </span>
        </span>
      </label>
      {error && <ErrorMessage message={error} className="mt-3" />}
      <Button
        type="button"
        fullWidth
        className="mt-5 min-h-[52px] !rounded-hf-m !text-[16px] !font-bold !shadow-none"
        disabled={isUpdating}
        onClick={() => void onAgree(statistics).catch(() => undefined)}
      >
        {isUpdating ? '동의 처리 중…' : '확인하고 개인일지 시작하기'}
      </Button>
    </section>
  );
}

/** 일지 동의는 저장됐지만 통계 활용 동의 저장만 실패했을 때 게이트 밖에서 보이는 안내. */
export function HealthStatisticsSaveNotice({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-hf-m border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-[1.55] text-amber-900 shadow-card">
      <p className="min-w-0 flex-1">{message}</p>
      <button type="button" onClick={onClose} className="shrink-0 px-1 text-[15px] leading-none" aria-label="안내 닫기">
        ×
      </button>
    </div>
  );
}
