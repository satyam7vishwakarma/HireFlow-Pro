import { Suspense } from "react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/authorization";

import DashboardShell from "@/components/dashboard/DashboardShell";

import DashboardOverview, {
  type DashboardStat,
} from "@/components/dashboard/DashboardOverview";

async function CandidateDashboard() {
  const user = await requireRole("CANDIDATE");

  const [
    applications,
    savedJobs,
    shortlisted,
    interviews,
    recentApplications,
  ] = await Promise.all([
    prisma.application.count({
      where: {
        candidateId: user.id,
      },
    }),

    prisma.savedJob.count({
      where: {
        userId: user.id,
      },
    }),

    prisma.application.count({
      where: {
        candidateId: user.id,
        status: "SHORTLISTED",
      },
    }),

    prisma.interview.count({
      where: {
        application: {
          candidateId: user.id,
        },
        status: "SCHEDULED",
        scheduledAt: {
          gte: new Date(),
        },
      },
    }),

    prisma.application.findMany({
      where: {
        candidateId: user.id,
      },
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        status: true,
        job: {
          select: {
            title: true,
            company: true,
          },
        },
      },
    }),
  ]);

  const stats: DashboardStat[] = [
    {
      label: "My Applications",
      value: applications,
      icon: "applications",
      color: "violet",
      description: "Total jobs you have applied for",
    },
    {
      label: "Saved Jobs",
      value: savedJobs,
      icon: "saved",
      color: "cyan",
      description: "Your bookmarked opportunities",
    },
    {
      label: "Shortlisted",
      value: shortlisted,
      icon: "hired",
      color: "emerald",
      description: "Currently shortlisted applications",
    },
    {
      label: "Upcoming Interviews",
      value: interviews,
      icon: "interviews",
      color: "amber",
      description: "Your future scheduled interviews",
    },
  ];

  return (
    <DashboardShell user={user}>
      <DashboardOverview
        name={user.name}
        role="Candidate"
        description="Discover your next career opportunity, track job applications and prepare for upcoming interviews."
        stats={stats}
        activity={recentApplications.map((item) => ({
          title: item.job.title,
          description: item.job.company,
          status: item.status,
        }))}
      />
    </DashboardShell>
  );
}

export default function CandidatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />
        </div>
      }
    >
      <CandidateDashboard />
    </Suspense>
  );
}