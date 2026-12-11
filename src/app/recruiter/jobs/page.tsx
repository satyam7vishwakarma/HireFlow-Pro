import { Suspense } from "react";

import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import JobManagement from "@/components/recruiter/JobManagement";

async function RecruiterJobsContent() {
  const user = await requireRole("RECRUITER");

  return (
    <DashboardShell user={user}>
      <JobManagement />
    </DashboardShell>
  );
}

export default function RecruiterJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <RecruiterJobsContent />
    </Suspense>
  );
}