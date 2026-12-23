import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HealthDataConsentGate } from '@/components/journal/HealthDataConsentGate';

describe('HealthDataConsentGate', () => {
  it('requires an explicit action before enabling journal access', async () => {
    const onAgree = vi.fn().mockResolvedValue(undefined);
    render(<HealthDataConsentGate isUpdating={false} onAgree={onAgree} />);

    expect(onAgree).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '확인하고 개인일지 시작하기' }));
    await waitFor(() => expect(onAgree).toHaveBeenCalledWith(false));
  });

  it('passes the optional statistics choice and keeps the full notice', async () => {
    const onAgree = vi.fn().mockResolvedValue(undefined);
    render(<HealthDataConsentGate isUpdating={false} onAgree={onAgree} />);

    const checkbox = screen.getByRole('checkbox', { name: /건강정보 통계 활용/ });
    expect(checkbox).not.toBeChecked();
    expect(screen.getByText(/메모와 게시글 내용은 제외/)).toBeInTheDocument();
    expect(screen.getByText(/거부해도 개인일지를 포함한 기본 기능을 이용할 수 있고/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '건강정보 통계 활용' })).toHaveAttribute('href', '/privacy#health-statistics');

    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: '확인하고 개인일지 시작하기' }));
    await waitFor(() => expect(onAgree).toHaveBeenCalledWith(true));
  });

  it('surfaces update failures without hiding the consent action', () => {
    render(
      <HealthDataConsentGate
        isUpdating={false}
        error="consent update failed"
        onAgree={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByText('consent update failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '확인하고 개인일지 시작하기' })).toBeEnabled();
  });

  it('locks the statistics choice while saving so the sent value cannot change', () => {
    render(<HealthDataConsentGate isUpdating onAgree={vi.fn().mockResolvedValue(undefined)} />);
    expect(screen.getByRole('checkbox', { name: /건강정보 통계 활용/ })).toBeDisabled();
  });
});
