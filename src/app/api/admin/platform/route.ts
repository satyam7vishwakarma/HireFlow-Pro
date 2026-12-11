import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await getCurrentUser();

    if (!user) {
      return reply({ success: false, message: "Authentication required" }, 401);
    }

    if (user.role !== "ADMIN") {
      return reply({ success: false, message: "Access denied" }, 403);
    }

    const mode = request.nextUrl.searchParams.get("mode") || "analytics";

    const search = (
      request.nextUrl.searchParams.get("search") || ""
    ).trim().slice(0, 100);

    const rawPage = Number(
      request.nextUrl.searchParams.get("page") || 1
    );

    const page = Number.isFinite(rawPage)
      ? Math.max(1, Math.min(100000, Math.floor(rawPage)))
      : 1;

    const limit = 20;
    const skip = (page - 1) * limit;

    if (mode === "jobs") {
      const where = search ? {
        OR: [
          { title: { contains: search, mode: "insensitive" as const } },
          { company: { contains: search, mode: "insensitive" as const } },
          { location: { contains: search, mode: "insensitive" as const } },
        ],
      } : {};

      const [jobs, total] = await Promise.all([
        prisma.job.findMany({
          where,
          skip,
          take: limit,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
            type: true,
            workMode: true,
            status: true,
            createdAt: true,
            recruiter: {
              select: { name: true },
            },
            _count: {
              select: { applications: true },
            },
          },
        }),
        prisma.job.count({ where }),
      ]);

      return reply({
        success: true,
        jobs,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    if (mode === "applications") {
      const where = search ? {
        OR: [
          {
            candidate: {
              name: { contains: search, mode: "insensitive" as const },
            },
          },
          {
            job: {
              title: { contains: search, mode: "insensitive" as const },
            },
          },
          {
            job: {
              company: { contains: search, mode: "insensitive" as const },
            },
          },
        ],
      } : {};

      const [applications, total] = await Promise.all([
        prisma.application.findMany({
          where,
          skip,
          take: limit,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: {
            id: true,
            status: true,
            createdAt: true,
            candidate: {
              select: { name: true },
            },
            job: {
              select: { title: true, company: true },
            },
          },
        }),
        prisma.application.count({ where }),
      ]);

      return reply({
        success: true,
        applications,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    if (mode === "settings") {
      return reply({
        success: true,
        account: {
          name: user.name,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
        },
        platform: {
          name: "HireFlow Pro",
          database: "PostgreSQL",
          storage: "Supabase",
          authentication: "Database-backed sessions",
        },
      });
    }

    if (mode === "analytics") {
      const [
        users,
        candidates,
        recruiters,
        inactiveRecruiters,
        jobs,
        openJobs,
        applications,
        interviews,
        hired,
        applicationStages,
        jobStages,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: "CANDIDATE" } }),
        prisma.user.count({ where: { role: "RECRUITER" } }),
        prisma.user.count({
          where: { role: "RECRUITER", isActive: false },
        }),
        prisma.job.count(),
        prisma.job.count({ where: { status: "OPEN" } }),
        prisma.application.count(),
        prisma.interview.count(),
        prisma.application.count({ where: { status: "HIRED" } }),
        prisma.application.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        prisma.job.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
      ]);

      return reply({
        success: true,
        stats: {
          users,
          candidates,
          recruiters,
          inactiveRecruiters,
          jobs,
          openJobs,
          applications,
          interviews,
          hired,
        },
        applicationStages: applicationStages.map((item) => ({
          name: item.status,
          count: item._count._all,
        })),
        jobStages: jobStages.map((item) => ({
          name: item.status,
          count: item._count._all,
        })),
      });
    }

    return reply({ success: false, message: "Invalid mode" }, 400);
  } catch (error) {
    console.error("Admin platform error", error);

    return reply({
      success: false,
      message: "Unable to load platform data",
    }, 500);
  }
}