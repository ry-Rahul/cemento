/** Cemento mark: a "C" laid in brick courses. Keep in sync with app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="7" fill="#c2410c" />
      <g fill="#fff">
        <rect x="7" y="6" width="11" height="4.25" rx="0.75" />
        <rect x="19" y="6" width="6" height="4.25" rx="0.75" />
        <rect x="7" y="11.25" width="5" height="4.25" rx="0.75" />
        <rect x="7" y="16.5" width="5" height="4.25" rx="0.75" />
        <rect x="7" y="21.75" width="11" height="4.25" rx="0.75" />
        <rect x="19" y="21.75" width="6" height="4.25" rx="0.75" />
      </g>
    </svg>
  );
}
