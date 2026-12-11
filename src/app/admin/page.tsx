import { Suspense } from "react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import DashboardOverview, {
  type DashboardStat,
} from "@/components/dashboard/DashboardOverview";

async function AdminDashboard() {
  const user = await requireRole("ADMIN");

  const [
    totalUsers,
    totalRecruiters,
    pendingRecruiters,
    totalJobs,
    recentUsers,
  ] = await Promise.all([
    prisma.user.count(),

    prisma.user.count({
      where: {
        role: "RECRUITER",
      },
    }),

    prisma.user.count({
      where: {
        role: "RECRUITER",
        isActive: false,
      },
    }),

    prisma.job.count(),

    prisma.user.findMany({
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
      },
    }),
  ]);

  const stats: DashboardStat[] = [
    {
      label: "Total Users",
      value: totalUsers,
      icon: "users",
      color: "violet",
      description: "All registered platform accounts",
    },
    {
      label: "Recruiters",
      value: totalRecruiters,
      icon: "approval",
      color: "cyan",
      description: "Registered recruiter accounts",
    },
    {
      label: "Inactive Recruiters",
      value: pendingRecruiters,
      icon: "pending",
      color: "amber",
      description: "Pending approval or deactivated",
    },
    {
      label: "Total Jobs",
      value: totalJobs,
      icon: "jobs",
      color: "emerald",
      description: "All jobs across the platform",
    },
  ];

  return (
    <DashboardShell user={user}>
      <DashboardOverview
        name={user.name}
        role="Administrator"
        description="Manage users, monitor recruiter accounts and oversee recruitment activity across the HireFlow Pro platform."
        stats={stats}
        activity={recentUsers.map((item) => ({
          title: item.name,
          description: `${item.role} account registered`,
          status: item.isActive ? "ACTIVE" : "INACTIVE",
        }))}
      />
    </DashboardShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}