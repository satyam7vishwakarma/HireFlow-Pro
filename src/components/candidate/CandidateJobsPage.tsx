import { Suspense } from "react";

import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import JobPortal, {
  type PortalMode,
} from "@/components/candidate/JobPortal";

async function CandidateJobsContent({
  mode,
}: {
  mode: PortalMode;
}) {
  const user = await requireRole("CANDIDATE");

  return (
    <DashboardShell user={user}>
      <JobPortal mode={mode} />
    </DashboardShell>
  );
}

export default function CandidateJobsPage({
  mode,
}: {
  mode: PortalMode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <CandidateJobsContent mode={mode} />
    </Suspense>
  );
}