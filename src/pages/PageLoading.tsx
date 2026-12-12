export function PageLoading() {
  return (
    <div role="status" aria-live="polite" className="container min-h-[100svh] py-24">
      <div className="h-8 w-64 animate-pulse rounded bg-sand" />
      <div className="mt-4 h-4 w-96 max-w-full animate-pulse rounded bg-sand/70" />
      <span className="sr-only">Chargement… / Loading…</span>
    </div>
  );
}
