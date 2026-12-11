import { Suspense } from "react";

import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import UserManagement from "@/components/admin/UserManagement";

async function AdminUsersContent() {
  const user = await requireRole("ADMIN");

  return (
    <DashboardShell user={user}>
      <UserManagement />
    </DashboardShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}