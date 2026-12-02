export function ApiFeedback({
  loading,
  error,
}: {
  loading?: string;
  error?: string | null;
}) {
  return (
    <div className="mt-5" aria-live="polite">
      {loading ? (
        <p role="status" className="text-small text-muted-foreground">
          {loading}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-small text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
