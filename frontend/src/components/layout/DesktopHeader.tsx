'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/brand/BrandMark';
import { InlineTopActions } from '@/components/layout/InlineTopActions';
import { DESKTOP_NAV_ITEMS } from '@/lib/navigation';
import { cn } from '@/lib/cn';

function isNavActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/journal' && pathname === '/record') return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 hidden border-b border-[#DDD3C2] bg-hf-page lg:block">
      <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-10 px-6">
        <Link href="/" className="shrink-0" aria-label="헤르프리 홈">
          <BrandMark variant="glyph" />
        </Link>

        <nav className="flex h-full flex-1 items-center gap-7" aria-label="주요 메뉴">
          {DESKTOP_NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={isNavActive(pathname, item.href) ? 'page' : undefined}
              className={cn(
                'flex h-full items-center border-b-2 pt-0.5 text-[16px] transition-colors hover:text-[#0B3B36] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                isNavActive(pathname, item.href) ? 'border-[#0B3B36] font-bold text-[#0B3B36]' : 'border-transparent font-medium text-[#5C645A]',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <InlineTopActions />
      </div>
    </header>
  );
}
