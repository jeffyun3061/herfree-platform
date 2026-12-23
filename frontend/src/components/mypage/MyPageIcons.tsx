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

export function BookmarkIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" />
    </svg>
  );
}

export function NotebookIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 3.5v17M12.5 8h3M12.5 11.5h3" />
    </svg>
  );
}

export function UserGearIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20a6.5 6.5 0 0 1 9.5-5.8" />
      <circle cx="17.5" cy="17.5" r="2" />
      <path d="M17.5 14v1.5M17.5 19.5V21M14 17.5h1.5M19.5 17.5H21" />
    </svg>
  );
}

export function ShieldIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M12 3.5l7 2.5v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" />
      <path d="M9.2 12l2 2 3.6-3.8" />
    </svg>
  );
}

export function MegaphoneIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M4 10v4h3l7 4V6L7 10z" />
      <path d="M7 14l1.2 5h2.3L10 15.2M17.5 9.5a3.5 3.5 0 0 1 0 5" />
    </svg>
  );
}

export function SproutIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M12 20v-8" />
      <path d="M12 12c0-3.5-2.5-6-6.5-6 0 3.6 2.6 6 6.5 6z" />
      <path d="M12 14.5c0-3.3 2.4-5.5 6.5-5.5 0 3.3-2.5 5.5-6.5 5.5z" />
    </svg>
  );
}
