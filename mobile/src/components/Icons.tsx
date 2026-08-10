interface IconProps {
  className?: string;
  filled?: boolean;
}

export function HomeIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 11.5L12 4l8 7.5M6 9.5V19a1 1 0 001 1h3v-5a2 2 0 012-2 2 2 0 012 2v5h3a1 1 0 001-1V9.5"
        stroke="currentColor"
        strokeWidth={filled ? 0 : 1.8}
        fill={filled ? "currentColor" : "none"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CircleUsersIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth={1.8} fill={filled ? "currentColor" : "none"} />
      <path
        d="M4 19c0-2.8 2.2-5 5-5s5 2.2 5 5"
        stroke="currentColor"
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="17" cy="7" r="2.3" stroke="currentColor" strokeWidth={1.8} fill="none" />
      <path
        d="M14.5 19c.2-2.3 1.8-4.1 4-4.4"
        stroke="currentColor"
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckInIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 21s7-6.1 7-11.5A7 7 0 105 9.5C5 14.9 12 21 12 21z"
        stroke="currentColor"
        strokeWidth={1.8}
        fill={filled ? "currentColor" : "none"}
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.3" r="2.2" stroke="currentColor" fill={filled ? "#fff" : "none"} strokeWidth={filled ? 0 : 1.8} />
    </svg>
  );
}

export function SettingsIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth={1.8} fill={filled ? "currentColor" : "none"} />
      <path
        d="M19.4 13.5a1.7 1.7 0 000-3l-.8-.4a1.7 1.7 0 01-.9-1.6l.1-.9a1.7 1.7 0 00-1.5-1.9l-.9-.1a1.7 1.7 0 01-1.4-1l-.4-.8a1.7 1.7 0 00-3 0l-.4.8a1.7 1.7 0 01-1.4 1l-.9.1a1.7 1.7 0 00-1.5 1.9l.1.9a1.7 1.7 0 01-.9 1.6l-.8.4a1.7 1.7 0 000 3l.8.4a1.7 1.7 0 01.9 1.6l-.1.9a1.7 1.7 0 001.5 1.9l.9.1a1.7 1.7 0 011.4 1l.4.8a1.7 1.7 0 003 0l.4-.8a1.7 1.7 0 011.4-1l.9-.1a1.7 1.7 0 001.5-1.9l-.1-.9a1.7 1.7 0 01.9-1.6l.8-.4z"
        stroke="currentColor"
        strokeWidth={1.4}
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProgressIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <rect x="3" y="14" width="3" height="7" rx="1" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.8} />
      <rect x="9" y="9" width="3" height="12" rx="1" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.8} />
      <rect x="15" y="4" width="3" height="17" rx="1" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.8} />
      {!filled && <path d="M4.5 12.5l5-5 4 3 5-6" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function BellIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
        stroke="currentColor"
        strokeWidth={1.8}
        fill={filled ? "currentColor" : "none"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LocationIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 21s7-6.1 7-11.5A7 7 0 105 9.5C5 14.9 12 21 12 21z"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.3" r="2.2" stroke="currentColor" strokeWidth={1.8} />
    </svg>
  );
}

export function HeartPulseIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 12h3l2-4 3 8 2-6 1.5 2H21"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DumbbellIcon({ className = "w-6 h-6", filled }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      {filled ? (
        <>
          <rect x="1.5" y="10" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="4.5" y="8" width="2.5" height="8" rx="1" fill="currentColor" />
          <rect x="17" y="8" width="2.5" height="8" rx="1" fill="currentColor" />
          <rect x="19.5" y="10" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="7" y="11" width="10" height="2" rx="1" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="1.5" y="10" width="3" height="4" rx="1" stroke="currentColor" strokeWidth="1.7" />
          <rect x="4.5" y="8" width="2.5" height="8" rx="1" stroke="currentColor" strokeWidth="1.7" />
          <rect x="17" y="8" width="2.5" height="8" rx="1" stroke="currentColor" strokeWidth="1.7" />
          <rect x="19.5" y="10" width="3" height="4" rx="1" stroke="currentColor" strokeWidth="1.7" />
          <line x1="7" y1="12" x2="17" y2="12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function CheckBadgeIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M9 12.5l2 2 4-4.5M12 3l2.1 1.1 2.4-.3 1 2.2 2.2 1-.3 2.4L21 12l-1.6 1.6.3 2.4-2.2 1-1 2.2-2.4-.3L12 21l-2.1-1.1-2.4.3-1-2.2-2.2-1 .3-2.4L3 12l1.6-1.6-.3-2.4 2.2-1 1-2.2 2.4.3z"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
