import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import {
  NavSection,
  VALID_DASHBOARD_SECTIONS,
} from "@/lib/dashboard-sections";

export function generateStaticParams() {
  return VALID_DASHBOARD_SECTIONS.filter((s) => s !== "dashboard").map(
    (section) => ({ section })
  );
}

async function DashboardSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const normalized = section.toLowerCase() as NavSection;

  if (
    !VALID_DASHBOARD_SECTIONS.includes(normalized) ||
    normalized === "dashboard"
  ) {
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
