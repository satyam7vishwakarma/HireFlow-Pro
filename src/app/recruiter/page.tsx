import { Suspense } from "react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import DashboardOverview, {
  type DashboardStat,
} from "@/components/dashboard/DashboardOverview";

async function RecruiterDashboard() {
  const user = await requireRole("RECRUITER");

  const [
    activeJobs,
    totalApplications,
    shortlisted,
    interviews,
    recentApplications,
  ] = await Promise.all([
    prisma.job.count({
      where: {
        recruiterId: user.id,
        status: "OPEN",
      },
    }),

    prisma.application.count({
      where: {
        job: {
          recruiterId: user.id,
        },
      },
    }),

    prisma.application.count({
      where: {
        job: {
          recruiterId: user.id,
        },
        status: "SHORTLISTED",
      },
    }),

    prisma.interview.count({
      where: {
        application: {
          job: {
            recruiterId: user.id,
          },
        },
        status: "SCHEDULED",
        scheduledAt: {
          gte: new Date(),
        },
      },
    }),

    prisma.application.findMany({
      where: {
        job: {
          recruiterId: user.id,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      select: {
        status: true,
        candidate: {
          select: {
            name: true,
          },
        },
        job: {
          select: {
            title: true,
          },
        },
      },
    }),
  ]);

  const stats: DashboardStat[] = [
    {
      label: "Active Jobs",
      value: activeJobs,
      icon: "jobs",
      color: "violet",
      description: "Your open job opportunities",
    },
    {
      label: "Applications",
      value: totalApplications,
      icon: "applications",
      color: "cyan",
      description: "Applications received for your jobs",
    },
    {
      label: "Shortlisted",
      value: shortlisted,
      icon: "users",
      color: "emerald",
      description: "Candidates currently shortlisted",
    },
    {
      label: "Upcoming Interviews",
      value: interviews,
      icon: "interviews",
      color: "amber",
      description: "Future scheduled interviews",
    },
  ];

  return (
    <DashboardShell user={user}>
      <DashboardOverview
        name={user.name}
        role="Recruiter"
        description="Manage your job openings, discover talented candidates and organize your recruitment workflow from one workspace."
        stats={stats}
        activity={recentApplications.map((item) => ({
          title: item.candidate.name,
          description: `Applied for ${item.job.title}`,
          status: item.status,
        }))}
      />
    </DashboardShell>
  );
}

export default function RecruiterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <RecruiterDashboard />
    </Suspense>
  );
}