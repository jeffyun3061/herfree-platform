'use client';

import { cn } from '@/lib/cn';

export type JournalTabId = 'today' | 'records' | 'insights';

const TABS: { id: JournalTabId; label: string }[] = [
  { id: 'today', label: '기록' },
  { id: 'records', label: '일지' },
  { id: 'insights', label: '요약' },
];

type JournalTabBarProps = {
  active: JournalTabId;
  onChange: (tab: JournalTabId) => void;
};

export function JournalTabBar({ active, onChange }: JournalTabBarProps) {
  return (
    <nav
      className="mx-auto grid w-full max-w-app lg:mx-0 grid-cols-3 rounded-hf-m bg-[#EBE2D1] p-1"
      aria-label="개인일지 메뉴"
    >
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'min-h-11 rounded-hf-s text-[14px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
            active === tab.id
              ? 'hf-lift-s bg-primary font-bold text-white'
              : 'text-[#5C645A] hover:text-[#1E2621]',
          )}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
