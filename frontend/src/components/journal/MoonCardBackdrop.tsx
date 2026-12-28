import { MoonImage } from '@/components/home/moon/MoonImage';
import { cn } from '@/lib/cn';

/** 짙은 녹색 카드 글자 뒤에 걸린 달. 글자가 지나가도 읽히게 왼쪽으로 갈수록 녹색에 잠긴다. 새 달 무렵에도 카드가 비어 보이지 않게 늘 보름달로 둔다. */
export function MoonCardBackdrop({ className }: { className?: string }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <MoonImage date={null} className={cn('!absolute', className)} />
      <div className="absolute inset-x-0 -bottom-px top-0 bg-[linear-gradient(90deg,#0B3B36_50%,rgba(11,59,54,0.62)_68%,rgba(11,59,54,0)_84%)]" />
    </div>
  );
}
