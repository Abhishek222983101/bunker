/** The Bunker mark: a key ring and stem, the one graphic the product owns (same drawing as the Bunker Key icon). */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="9.2" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12.7 12h6.3M16.9 12v2.6M14.7 12v1.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}
