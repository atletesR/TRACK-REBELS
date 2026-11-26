export function DumbbellIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7.5 12h9" />
      <rect x="3" y="8.5" width="2.5" height="7" rx="1" />
      <rect x="5.5" y="7.5" width="2.5" height="9" rx="1" />
      <rect x="16" y="7.5" width="2.5" height="9" rx="1" />
      <rect x="18.5" y="8.5" width="2.5" height="7" rx="1" />
    </svg>
  );
}

export function TrackRebelsLogo({ className = "h-7" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo-trackrebels.svg"
        alt="Track Rebels"
        className="h-8 w-8 shrink-0 object-contain drop-shadow-none"
      />
      <div className="flex flex-col">
        <span className="font-bold tracking-tight text-[18px] leading-tight text-[#000000] uppercase">
          TRACK REBELS
        </span>
      </div>
    </div>
  );
}
