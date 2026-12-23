import { DashboardClient } from "@/components/DashboardClient";
import { getDashboardBootstrapData } from "@/lib/dashboard-bootstrap";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialData = await getDashboardBootstrapData();
  return <DashboardClient initialSection="dashboard" initialData={initialData} />;
}
