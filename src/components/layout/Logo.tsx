// The FOUND IT mark: a luggage tag in the school's two colours.
export function TagMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 6h-2.6a4 4 0 0 0-3 1.3L7 11a4 4 0 0 0-1 2.7V26a4 4 0 0 0 4 4h6Z" fill="#e566a6" />
      <path d="M16 6h2.6a4 4 0 0 1 3 1.3L25 11a4 4 0 0 1 1 2.7V26a4 4 0 0 1-4 4h-6Z" fill="#0198dc" />
      <circle cx="16" cy="13" r="2.6" fill="#fff" />
      <path d="M16 13C11 6 14 1.5 17 1.5S21 6 16 13" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
