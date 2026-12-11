import { Suspense } from "react";
import { requireRole } from "@/lib/authorization";
import DashboardShell from "@/components/dashboard/DashboardShell";
import ProfileManager from "@/components/candidate/ProfileManager";

async function Content() {
  const user = await requireRole("CANDIDATE");

  return (
    <DashboardShell user={user}>
      <ProfileManager resumeOnly />
    </DashboardShell>
  );
}

export default function CandidateResumePage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-slate-400">Loading resume...</div>
    }>
      <Content />
    </Suspense>
  );
}