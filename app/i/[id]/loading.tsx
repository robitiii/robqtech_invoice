export default function HostedInvoiceLoading() {
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 animate-pulse rounded-md bg-slate-100" />
          <div className="h-9 w-32 animate-pulse rounded-md bg-slate-200" />
        </div>
      </div>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="aspect-[210/297] w-full animate-pulse rounded-lg border border-slate-200 bg-white" />
      </main>
    </div>
  );
}
