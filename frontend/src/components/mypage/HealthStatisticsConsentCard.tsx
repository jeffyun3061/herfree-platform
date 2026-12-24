'use client';

import { useEffect, useState } from 'react';
import {
  fetchHealthStatisticsConsent,
  updateHealthStatisticsConsent,
} from '@/lib/api/users';
import { getErrorMessage } from '@/lib/api/client';
import { CONSENT_BUTTON_CLASS, CONSENT_REVOKE_CLASS, ConsentSection } from '@/components/mypage/ConsentSection';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SOFT_DIALOG_CLASS } from '@/components/ui/Modal';

export function HealthStatisticsConsentCard() {
  const [agreed, setAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchHealthStatisticsConsent()
      .then((response) => {
        if (active) setAgreed(response.agreed);
      })
      .catch((error) => {
        if (active) setMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateConsent = async (next: boolean) => {
    if (isLoading || isSaving) return;
    setIsSaving(true);
    setMessage(null);
    try {
      const response = await updateHealthStatisticsConsent(next);
      setAgreed(response.agreed);
      setMessage(response.agreed
        ? '건강정보 통계 활용에 동의했습니다.'
        : '동의를 철회했습니다. 이후 통계 집계에서 제외됩니다.');
      setWithdrawOpen(false);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <ConsentSection
        eyebrow="선택 동의"
        title="건강정보 통계 활용"
        status={isLoading ? '확인 중' : agreed ? '동의함' : '동의하지 않음'}
        agreed={agreed}
        lines={['최소 표본 집계에만 참여합니다.', '메모와 게시글 내용은 제외됩니다.']}
        policyHref="/privacy#health-statistics"
        message={message}
      >
        {agreed ? (
          <Button type="button" variant="secondary" fullWidth className={CONSENT_REVOKE_CLASS} disabled={isLoading || isSaving} onClick={() => setWithdrawOpen(true)}>
            동의 철회
          </Button>
        ) : (
          <Button type="button" fullWidth className={CONSENT_BUTTON_CLASS} disabled={isLoading || isSaving} onClick={() => void updateConsent(true)}>
            {isSaving ? '처리 중…' : '동의하기'}
          </Button>
        )}
      </ConsentSection>
      <ConfirmModal
        open={withdrawOpen}
        className={SOFT_DIALOG_CLASS}
        title="건강정보 통계 활용 동의 철회"
        message={'동의를 철회하면 이후 공개·운영 통계 집계에서 기록이 제외됩니다.\n개인 일지와 커뮤니티 기능은 그대로 이용할 수 있습니다.'}
        confirmLabel="동의 철회"
        variant="danger"
        isLoading={isSaving}
        onConfirm={() => void updateConsent(false)}
        onClose={() => setWithdrawOpen(false)}
      />
    </>
  );
}
