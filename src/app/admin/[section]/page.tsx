import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/authorization";
import DashboardShell from "@/components/dashboard/DashboardShell";
import AdminPlatform, {
  type AdminMode,
} from "@/components/dashboard/AdminPlatform";

const sections: Record<string, AdminMode> = {
  jobs: "jobs",
  applications: "applications",
  analytics: "analytics",
  settings: "settings",
};

async function Content({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const user = await requireRole("ADMIN");
  const { section } = await params;

  if (!Object.prototype.hasOwnProperty.call(sections, section)) {
    notFound();
  }

  return (
    <DashboardShell user={user}>
      <AdminPlatform mode={sections[section]} />
    </DashboardShell>
  );
}

export default function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={
      <div className="p-8 text-slate-400">Loading workspace...</div>
    }>
      <Content params={params} />
    </Suspense>
  );
}