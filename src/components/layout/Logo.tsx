// The FOUND IT mark: a luggage tag with its punched hole and string.
export function TagMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M6 9.5 13.2 3.6a2 2 0 0 1 2.5 0L23 9.5a2 2 0 0 1 .7 1.6V27a2 2 0 0 1-2 2H7.3a2 2 0 0 1-2-2V11.1a2 2 0 0 1 .7-1.6Z" fill="#b0306f" />
      <path d="M8.5 20h12M8.5 24h8" stroke="#f6bcd9" strokeWidth="2" strokeLinecap="round" />
      <circle cx="14.5" cy="11" r="2.6" fill="var(--ground)" stroke="#0198dc" strokeWidth="1.6" />
      <path d="M14.5 8.4C14 5 17 2.5 20.5 3.5" fill="none" stroke="#0198dc" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
