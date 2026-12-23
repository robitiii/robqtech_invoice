export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen bg-[#f8fafc]">
      {/* Sidebar skeleton */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 lg:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-9 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      </aside>

      {/* Main area skeleton */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="flex items-center gap-3">
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-8 w-8 animate-pulse rounded-full bg-slate-200" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 h-7 w-28 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-16 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 p-4">
              <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
              <div className="h-9 w-48 animate-pulse rounded-md bg-slate-100" />
            </div>
            <div className="divide-y divide-slate-100">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 px-4 py-3.5"
                >
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="hidden h-4 w-44 animate-pulse rounded bg-slate-100 sm:block" />
                  <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
