type IconProps = { className?: string };

const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function LockIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function PencilIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" />
      <path d="M14.5 6.5l3 3" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function CalendarIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </svg>
  );
}

export function QuestionIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.5M12 17v.01" />
    </svg>
  );
}

export function VideoIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10.5 9.5l4 2.5-4 2.5z" />
    </svg>
  );
}

export function ConsultIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M9 4h11v9h-3v3l-3.5-3H9z" />
      <path d="M6 9H4v8h2v3l3.2-3H13" />
    </svg>
  );
}

export function HeartIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

export function CommentIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.2A7.5 7.5 0 1 1 20 11.5z" />
    </svg>
  );
}

export function ReplyArrowIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M6 5v7a3 3 0 0 0 3 3h9M14 11l4 4-4 4" />
    </svg>
  );
}
