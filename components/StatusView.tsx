export function LoadingView({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-neutral-500" role="status" aria-live="polite">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center" role="alert">
      <div className="text-3xl">⚠️</div>
      <p className="max-w-md text-sm text-neutral-600">{message}</p>
      <button
        onClick={onRetry}
        className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        Try again
      </button>
    </div>
  );
}

export function EmptyView({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
      <div className="text-3xl">🍽️</div>
      <p className="text-sm font-medium text-neutral-700">{title}</p>
      <p className="max-w-md text-sm text-neutral-500">{message}</p>
    </div>
  );
}
