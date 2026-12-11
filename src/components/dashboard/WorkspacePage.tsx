import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import HiringWorkspace, {
  type WorkspaceMode,
} from "@/components/dashboard/HiringWorkspace";

type Role = "ADMIN" | "RECRUITER" | "CANDIDATE";

interface Props {
  mode: WorkspaceMode;
  allowedRoles: Role[];
}

async function WorkspaceContent({ mode, allowedRoles }: Props) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  if (!allowedRoles.includes(user.role)) {
    redirect(`/${user.role.toLowerCase()}`);
  }

  return (
    <DashboardShell user={user}>
      <HiringWorkspace mode={mode} role={user.role} />
    </DashboardShell>
  );
}

export default function WorkspacePage(props: Props) {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
      </div>
    }>
      <WorkspaceContent {...props} />
    </Suspense>
  );
}
