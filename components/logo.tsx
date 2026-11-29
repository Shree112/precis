/** Précis mark: lines of text narrowing to a single point. Colours follow the theme. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="mark">
      <rect width="32" height="32" rx="8" fill="var(--ink)" />
      <rect x="8" y="8.5" width="16" height="3" rx="1.5" fill="var(--bg)" />
      <rect x="8" y="14.5" width="11" height="3" rx="1.5" fill="var(--bg)" />
      <rect x="8" y="20.5" width="6" height="3" rx="1.5" fill="var(--bg)" />
      <circle cx="19" cy="22" r="2.1" fill="#d51254" />
    </svg>
  );
}

export function Logo() {
  return <><Mark /><span>Précis</span></>;
}
