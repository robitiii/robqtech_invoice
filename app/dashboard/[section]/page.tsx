import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  DashboardClient,
  NavSection,
  VALID_DASHBOARD_SECTIONS,
} from "@/components/DashboardClient";

async function DashboardSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const normalized = section.toLowerCase() as NavSection;

  if (!VALID_DASHBOARD_SECTIONS.includes(normalized) || normalized === "dashboard") {
    notFound();
  }

  return <DashboardClient initialSection={normalized} />;
}

export default function DashboardSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <DashboardSectionContent params={params} />
    </Suspense>
  );
}
