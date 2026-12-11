import { Suspense } from "react";
import { requireRole } from "@/lib/authorization";
import DashboardShell from "@/components/dashboard/DashboardShell";
import CompanyProfile from "@/components/recruiter/CompanyProfile";

async function Content() {
  const user = await requireRole("RECRUITER");

  return (
    <DashboardShell user={user}>
      <CompanyProfile />
    </DashboardShell>
  );
}

export default function CompanyProfilePage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-slate-400">Loading company profile...</div>
    }>
      <Content />
    </Suspense>
  );
}