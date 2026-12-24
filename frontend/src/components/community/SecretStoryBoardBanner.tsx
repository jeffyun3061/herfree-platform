import { SECRET_STORY_BOARD_COPY } from '@/domain/board/privateBoard';
import { cn } from '@/lib/cn';

type SecretStoryBoardBannerProps = {
  className?: string;
};

export function SecretStoryBoardBanner({ className }: SecretStoryBoardBannerProps) {
  return (
    <div
      className={cn(
        'rounded-hf-m bg-[#E9F1EC] px-4 py-3',
        className,
      )}
    >
      <p className="text-[14px] font-bold text-[#1E2621]">{SECRET_STORY_BOARD_COPY.bannerTitle}</p>
      <p className="mt-1 whitespace-pre-line break-keep text-[14px] leading-[1.6] text-[#44534B]">
        {SECRET_STORY_BOARD_COPY.bannerDescription}
      </p>
    </div>
  );
}
