import { notFound } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getDashboardBootstrapData } from "@/lib/dashboard-bootstrap";
import {
  NavSection,
  VALID_DASHBOARD_SECTIONS,
} from "@/lib/dashboard-sections";

export const dynamic = "force-dynamic";

export default async function DashboardSectionPage({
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

  const initialData = await getDashboardBootstrapData();
  return <DashboardClient initialSection={normalized} initialData={initialData} />;
}
