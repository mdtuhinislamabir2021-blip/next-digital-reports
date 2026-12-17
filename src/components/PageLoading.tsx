/** Shown for the split second while an admin page loads, so it never looks frozen. */
export function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-900" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-zinc-400">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
        লোড হচ্ছে…
      </div>
    </div>
  );
}
