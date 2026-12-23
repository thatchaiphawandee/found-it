// The FOUND IT mark: a luggage tag in the school's two colours.
export function TagMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 6h-4.5L6 12v17a1 1 0 0 0 1 1h9Z" fill="#e566a6" />
      <path d="M16 6h4.5L26 12v17a1 1 0 0 1-1 1h-9Z" fill="#0198dc" />
      <circle cx="16" cy="13" r="2.6" fill="#fff" />
      <path d="M16 13C11 6 14 1.5 17 1.5S21 6 16 13" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
