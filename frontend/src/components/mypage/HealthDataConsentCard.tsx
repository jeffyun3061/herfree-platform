'use client';

import { useEffect, useState } from 'react';
import { CONSENT_BUTTON_CLASS, CONSENT_REVOKE_CLASS, ConsentSection } from '@/components/mypage/ConsentSection';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SOFT_DIALOG_CLASS } from '@/components/ui/Modal';
import { getErrorMessage } from '@/lib/api/client';
import { fetchHealthDataConsent, updateHealthDataConsent } from '@/lib/api/users';

/**
 * The journal consent is intentionally managed separately from statistics
 * consent. Revocation is destructive: the API deletes journal rows in the
 * same transaction before returning the revoked state.
 */
export function HealthDataConsentCard() {
  const [agreed, setAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchHealthDataConsent()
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
      const response = await updateHealthDataConsent(next);
      setAgreed(response.agreed);
      setMessage(response.agreed
        ? '개인일지 건강정보 처리 동의가 완료되었습니다.'
        : '동의를 철회하고 기존 개인일지 기록을 삭제했습니다.');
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
        eyebrow="개인일지"
        title="개인일지 건강정보 처리"
        status={isLoading ? '확인 중' : agreed ? '동의 중' : '동의하지 않음'}
        agreed={agreed}
        lines={['증상·투약·수면·스트레스·메모 등 개인일지 저장에 필요합니다.', '철회하면 기존 개인일지를 삭제하고 일지 API를 잠급니다.']}
        policyHref="/privacy#health-data"
        message={message}
      >
        {agreed ? (
          <Button type="button" variant="secondary" fullWidth className={CONSENT_REVOKE_CLASS} disabled={isLoading || isSaving} onClick={() => setWithdrawOpen(true)}>
            동의 철회 및 기록 삭제
          </Button>
        ) : (
          <Button type="button" fullWidth className={CONSENT_BUTTON_CLASS} disabled={isLoading || isSaving} onClick={() => void updateConsent(true)}>
            {isSaving ? '처리 중…' : '동의하고 개인일지 사용'}
          </Button>
        )}
      </ConsentSection>
      <ConfirmModal
        open={withdrawOpen}
        className={SOFT_DIALOG_CLASS}
        title="개인일지 건강정보 동의 철회"
        message={'동의를 철회하면 기존 개인일지 원문과 구조화 기록이 삭제되고 복구할 수 없습니다.\n커뮤니티와 건강통계 동의에는 영향을 주지 않습니다.'}
        confirmLabel="철회하고 기록 삭제"
        variant="danger"
        isLoading={isSaving}
        onConfirm={() => void updateConsent(false)}
        onClose={() => setWithdrawOpen(false)}
      />
    </>
  );
}
