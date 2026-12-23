export default function AppWorkspaceLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc]">
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-24 animate-pulse rounded-md bg-slate-100" />
          <div className="h-9 w-28 animate-pulse rounded-md bg-slate-200" />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-4">
          <div className="h-24 w-full animate-pulse rounded-lg border border-slate-200 bg-white" />
          <div className="h-48 w-full animate-pulse rounded-lg border border-slate-200 bg-white" />
          <div className="h-64 w-full animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
        <div className="hidden lg:block">
          <div className="aspect-[210/297] w-full animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
      </main>
    </div>
  );
}
