/**
 * Decorative illustration: three fanned-out tickets with perforations, drawn in the
 * app's own ticket shape. Purely visual, hidden from assistive technology.
 */
export function TicketStack({ className = '' }: { className?: string }) {
  const ticket =
    'M0 16a16 16 0 0 1 16-16h268a16 16 0 0 1 16 16v38a14 14 0 0 0 0 28v38a16 16 0 0 1-16 16H16a16 16 0 0 1-16-16V82a14 14 0 0 0 0-28Z';
  return (
    <svg aria-hidden viewBox="0 0 400 290" className={className}>
      <defs>
        <linearGradient id="ts-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <g transform="translate(40 86) rotate(-10)" opacity="0.5">
        <path d={ticket} fill="#2c2d35" stroke="#4b4c58" />
      </g>
      <g transform="translate(48 66) rotate(-3)" opacity="0.8">
        <path d={ticket} fill="#2c2d35" stroke="#4b4c58" />
      </g>
      <g transform="translate(60 50) rotate(5)">
        <path d={ticket} fill="#24252c" stroke="url(#ts-accent)" strokeWidth="1.5" />
        <line x1="210" y1="14" x2="210" y2="122" stroke="#4b4c58" strokeWidth="2" strokeDasharray="5 6" />
        <rect x="26" y="30" width="96" height="10" rx="5" fill="#4b4c58" />
        <rect x="26" y="52" width="150" height="16" rx="8" fill="#f3f2ef" opacity="0.9" />
        <rect x="26" y="96" width="110" height="9" rx="4.5" fill="#4b4c58" />
        <rect x="230" y="34" width="48" height="16" rx="8" fill="#f3f2ef" opacity="0.9" />
        <rect x="230" y="92" width="48" height="22" rx="11" fill="url(#ts-accent)" />
      </g>
    </svg>
  );
}
