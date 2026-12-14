export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#E30613" />
        <path d="M9 23V9h3.2l7.6 9.4V9H23v14h-3.2l-7.6-9.4V23H9z" fill="#fff" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-extrabold tracking-tight text-white">
          Next <span className="text-brand">Digital</span>
        </span>
      )}
    </span>
  );
}
