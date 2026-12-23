import Image from 'next/image';
import { BRAND_LOGO } from '@/domain/brand/assets';
import { cn } from '@/lib/cn';

type BrandMarkProps = {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** @deprecated 로고 옆 텍스트는 사용하지 않습니다. h. 마크만 표시됩니다. */
  showText?: boolean;
  /** glyph: 원형 없는 h. (화면 상단) | auth: 로그인·회원가입 h. | default·light: 밝은 배경 h. | onDark: 어두운 배경 */
  variant?: 'default' | 'auth' | 'onPrimary' | 'onDark' | 'light' | 'wrtn' | 'glyph';
};

const MARK_SIZE = { sm: 28, md: 36, lg: 44 } as const;
const AUTH_MARK_SIZE = { sm: 64, md: 76, lg: 88 } as const;

export function BrandMark({
  size = 'md',
  className,
  variant = 'default',
}: BrandMarkProps) {
  const resolvedVariant = variant === 'wrtn' ? 'auth' : variant;

  if (resolvedVariant === 'auth') {
    const dim = AUTH_MARK_SIZE[size];
    return (
      <div className={cn('flex shrink-0 items-center justify-center', className)}>
        <Image
          src={BRAND_LOGO.hMarkOnPrimary}
          alt="h."
          width={dim}
          height={dim}
          priority
          unoptimized
          className="rounded-full"
        />
      </div>
    );
  }

  if (resolvedVariant === 'glyph') {
    // 원본 PNG의 투명 여백을 잘라 글자만 보이게 한다.
    return (
      <span className={cn('relative block h-[26px] w-[27px] overflow-hidden', className)}>
        <Image
          src={BRAND_LOGO.hMarkOnDark}
          alt="h."
          width={60}
          height={60}
          unoptimized
          className="absolute -left-[17px] -top-[17px] h-[60px] w-[60px] max-w-none"
        />
      </span>
    );
  }

  if (resolvedVariant === 'onDark') {
    const dim = MARK_SIZE[size];
    return (
      <Image
        src={BRAND_LOGO.hMarkOnDark}
        alt="h."
        width={dim}
        height={dim}
        className={cn('rounded-full', className)}
      />
    );
  }

  const dim = MARK_SIZE[size];
  return (
    <Image
      src={BRAND_LOGO.hMarkOnPrimary}
      alt="h."
      width={dim}
      height={dim}
      className={cn('rounded-full', className)}
    />
  );
}
