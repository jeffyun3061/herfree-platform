import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { buildPublicPath } from '@/domain/assets/static';

/** STEP마다 하나씩 쓰는 풍경 사진. 결과 카드, 글 머리, 단계 목록이 같은 파일을 쓴다. */
export const stepPhoto = (step: number) => buildPublicPath(`images/check/step-${step}.webp`);

/** STEP 사진 위에 글을 얹는 카드. 결과 카드와 글 머리가 같은 사진으로 이어진다. */
export function StepPhotoCard({ step, className, children }: { step: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative isolate flex flex-col overflow-hidden rounded-[22px] bg-[#0B3B36] px-[22px] text-white shadow-[0_2px_4px_rgb(40_34_20/0.06),0_10px_26px_rgb(40_34_20/0.11)]', className)}>
      <img src={stepPhoto(step)} alt="" width={800} height={600} className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-[#07251F]/65" />
      {children}
    </div>
  );
}

/** 단계 목록 앞에 두는 작은 사진. 번호를 사진 위에 적는다. */
export function StepThumb({ step }: { step: number }) {
  return (
    <span aria-hidden className="hf-lift-s relative isolate flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-hf-m bg-[#0B3B36] text-[18px] font-bold text-white">
      <img src={stepPhoto(step)} alt="" width={800} height={600} className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <span className="absolute inset-0 -z-10 bg-[#07251F]/40" />
      {step}
    </span>
  );
}
