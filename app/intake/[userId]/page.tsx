import React, { Suspense } from "react";
import { ClientIntakeForm } from "@/components/ClientIntakeForm";

async function IntakeLoader({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <ClientIntakeForm ownerId={userId} />;
}

export default function ClientIntakePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading form...
        </div>
      }
    >
      <IntakeLoader params={params} />
    </Suspense>
  );
}
