import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isTrustedOrigin } from "@/lib/auth";
import { calculateSkillMatch } from "@/lib/skillMatching";
import { getSupabaseAdmin, resumeBucket } from "@/lib/supabaseAdmin";

const headers = { "Cache-Control": "no-store" };

const statuses = [
  "APPLIED",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFERED",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
] as const;

type Status = (typeof statuses)[number];

const transitions: Record<Status, Status[]> = {
  APPLIED: ["SCREENING", "REJECTED"],
  SCREENING: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "REJECTED"],
  INTERVIEW: ["OFFERED", "REJECTED"],
  OFFERED: ["HIRED", "REJECTED"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}

function fail(message: string, status: number) {
  return reply({ success: false, message }, status);
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("status"),
    applicationId: z.string().min(1).max(100),
    status: z.enum(statuses),
  }),
  z.object({
    action: z.literal("interview"),
    applicationId: z.string().min(1).max(100),
    title: z.string().trim().min(3).max(150),
    type: z.enum([
      "PHONE", "VIDEO", "IN_PERSON", "TECHNICAL", "HR",
    ]),
    scheduledAt: z.iso.datetime(),
    duration: z.number().int().min(15).max(180),
    meetingLink: z.string().trim().max(500).refine((value) => {
      if (!value) return true;
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }, "Enter a valid HTTPS meeting link"),
    location: z.string().trim().max(300),
  }),
  z.object({
    action: z.literal("interviewStatus"),
    interviewId: z.string().min(1).max(100),
    status: z.enum(["COMPLETED", "CANCELLED"]),
  }),
  z.object({
    action: z.literal("readAll"),
  }),
]);

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) return fail("Authentication required", 401);

    const params = request.nextUrl.searchParams;
    const mode = params.get("mode") || "applicants";

    const requestedPage = Number(params.get("page") || 1);
    const page = Number.isSafeInteger(requestedPage)
      ? Math.max(1, Math.min(100000, requestedPage))
      : 1;

    const limit = 50;
    const skip = (page - 1) * limit;

    if (mode === "notifications") {
      const where = { userId: user.id };

      const [notifications, total, unread] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.notification.count({ where }),
        prisma.notification.count({
          where: { ...where, isRead: false },
        }),
      ]);

      return reply({
        success: true,
        notifications,
        unread,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    if (mode === "interviews") {
      if (user.role !== "RECRUITER" && user.role !== "CANDIDATE") {
        return fail("Access denied", 403);
      }

      const where = user.role === "RECRUITER"
        ? { application: { job: { recruiterId: user.id } } }
        : { application: { candidateId: user.id } };

      const [interviews, total] = await Promise.all([
        prisma.interview.findMany({
          where,
          select: {
            id: true,
            title: true,
            type: true,
            status: true,
            scheduledAt: true,
            duration: true,
            meetingLink: true,
            location: true,
            application: {
              select: {
                job: {
                  select: { title: true, company: true },
                },
                candidate: {
                  select: { name: true },
                },
              },
            },
          },
          orderBy: { scheduledAt: "asc" },
          skip,
          take: limit,
        }),
        prisma.interview.count({ where }),
      ]);

      return reply({
        success: true,
        interviews,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    if (user.role !== "RECRUITER") {
      return fail("Recruiter access required", 403);
    }

    if (mode === "resume") {
      const application = await prisma.application.findFirst({
        where: {
          id: params.get("applicationId") || "",
          job: { recruiterId: user.id },
        },
        select: {
          resumeUrl: true,
          candidateId: true,
        },
      });

      const path = application?.resumeUrl;

      if (!application || !path ||
          !path.startsWith(`${application.candidateId}/`)) {
        return fail("Resume not available", 404);
      }

      const { data, error } = await getSupabaseAdmin()
        .storage.from(resumeBucket).download(path);

      if (error || !data) {
        return fail("Resume not available", 404);
      }

      return new NextResponse(await data.arrayBuffer(), {
        headers: {
          ...headers,
          "Content-Type": "application/pdf",
          "Content-Disposition":
            'attachment; filename="candidate-resume.pdf"',
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    if (mode === "analytics") {
      const [jobs, applications, interviews] = await Promise.all([
        prisma.job.groupBy({
          by: ["status"],
          where: { recruiterId: user.id },
          _count: { _all: true },
        }),
        prisma.application.groupBy({
          by: ["status"],
          where: { job: { recruiterId: user.id } },
          _count: { _all: true },
        }),
        prisma.interview.groupBy({
          by: ["status"],
          where: {
            application: { job: { recruiterId: user.id } },
          },
          _count: { _all: true },
        }),
      ]);

      return reply({
        success: true,
        analytics: {
          jobs: jobs.map((item) => ({
            status: item.status,
            count: item._count._all,
          })),
          applications: applications.map((item) => ({
            status: item.status,
            count: item._count._all,
          })),
          interviews: interviews.map((item) => ({
            status: item.status,
            count: item._count._all,
          })),
        },
      });
    }

    if (!["applicants", "pipeline"].includes(mode)) {
      return fail("Invalid workspace mode", 400);
    }

    const search = (params.get("search") || "").trim().slice(0, 100);

    const status = statuses.find(
      (item) => item === params.get("status")
    );

    const where = {
      job: { recruiterId: user.id },
      ...(status ? { status } : {}),
      ...(search ? {
        OR: [
          {
            candidate: {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          },
          {
            job: {
              title: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          },
        ],
      } : {}),
    };

    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        select: {
          id: true,
          status: true,
          createdAt: true,
          coverLetter: true,
          resumeUrl: true,
          job: {
            select: {
              title: true,
              company: true,
              skills: true,
            },
          },
          candidate: {
            select: {
              name: true,
              email: true,
              candidateProfile: {
                select: {
                  headline: true,
                  skills: true,
                  experience: true,
                  education: true,
                },
              },
            },
          },
        },
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip,
        take: limit,
      }),
      prisma.application.count({ where }),
    ]);

    return reply({
      success: true,
      applications: applications.map((item) => {
        const { resumeUrl, ...details } = item;

        return {
          ...details,
          hasResume: Boolean(resumeUrl),
          ...calculateSkillMatch(
            item.job.skills,
            item.candidate.candidateProfile?.skills || []
          ),
        };
      }),
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Workspace retrieval failed", error);
    return fail("Unable to load workspace", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const user = await getCurrentUser();

    if (!user) return fail("Authentication required", 401);

    const result = actionSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!result.success) {
      return fail(
        result.error.issues[0]?.message || "Invalid request",
        400
      );
    }

    const data = result.data;

    if (data.action === "readAll") {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });

      return reply({
        success: true,
        message: "Notifications marked as read",
      });
    }

    if (user.role !== "RECRUITER") {
      return fail("Recruiter access required", 403);
    }

    const outcome = await prisma.$transaction(async (tx) => {
      const recruiter = await tx.user.findFirst({
        where: {
          id: user.id,
          role: "RECRUITER",
          isActive: true,
        },
        select: { id: true },
      });

      if (!recruiter) {
        return { ok: false, message: "Recruiter unavailable" };
      }

      if (data.action === "interviewStatus") {
        const interview = await tx.interview.findFirst({
          where: {
            id: data.interviewId,
            status: "SCHEDULED",
            application: {
              job: { recruiterId: user.id },
            },
          },
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            application: {
              select: { candidateId: true },
            },
          },
        });

        if (!interview) {
          return { ok: false, message: "Interview not found" };
        }

        if (
          data.status === "COMPLETED" &&
          interview.scheduledAt.getTime() > Date.now()
        ) {
          return {
            ok: false,
            message: "Interview has not started yet",
          };
        }

        await tx.interview.update({
          where: { id: interview.id },
          data: { status: data.status },
        });

        await tx.notification.create({
          data: {
            userId: interview.application.candidateId,
            title: "Interview Updated",
            message: `${interview.title}: ${data.status.toLowerCase()}`,
            type: "INTERVIEW",
            link: "/candidate/interviews",
          },
        });

        return { ok: true, message: "Interview updated" };
      }

      const application = await tx.application.findFirst({
        where: {
          id: data.applicationId,
          job: { recruiterId: user.id },
        },
        select: {
          id: true,
          status: true,
          candidateId: true,
          candidate: { select: { isActive: true } },
          job: { select: { title: true } },
        },
      });

      if (!application) {
        return { ok: false, message: "Application not found" };
      }

      if (data.action === "status") {
        if (!transitions[application.status].includes(data.status)) {
          return {
            ok: false,
            message: "Invalid recruitment stage transition",
          };
        }

        if (!application.candidate.isActive &&
            data.status !== "REJECTED") {
          return {
            ok: false,
            message: "Candidate account is inactive",
          };
        }

        await tx.application.update({
          where: { id: application.id },
          data: { status: data.status },
        });

        await tx.applicationHistory.create({
          data: {
            applicationId: application.id,
            oldStatus: application.status,
            newStatus: data.status,
            changedBy: user.id,
          },
        });

        if (data.status === "REJECTED") {
          await tx.interview.updateMany({
            where: {
              applicationId: application.id,
              status: "SCHEDULED",
            },
            data: { status: "CANCELLED" },
          });
        }

        await tx.notification.create({
          data: {
            userId: application.candidateId,
            title: "Application Status Updated",
            message: `${application.job.title}: ${data.status.toLowerCase()}`,
            type: "APPLICATION",
            link: "/candidate/applications",
          },
        });

        return { ok: true, message: "Application status updated" };
      }

      if (
        !application.candidate.isActive ||
        !["SHORTLISTED", "INTERVIEW"].includes(application.status)
      ) {
        return {
          ok: false,
          message: "Shortlist an active candidate first",
        };
      }

      const scheduledAt = new Date(data.scheduledAt);

      if (scheduledAt.getTime() <= Date.now()) {
        return { ok: false, message: "Select a future time" };
      }

      const existing = await tx.interview.findFirst({
        where: {
          applicationId: application.id,
          status: "SCHEDULED",
        },
        select: { id: true },
      });

      if (existing) {
        return {
          ok: false,
          message: "An interview is already scheduled",
        };
      }

      await tx.interview.create({
        data: {
          applicationId: application.id,
          interviewerId: user.id,
          title: data.title,
          type: data.type,
          scheduledAt,
          duration: data.duration,
          meetingLink: data.meetingLink || null,
          location: data.location || null,
          status: "SCHEDULED",
        },
      });

      if (application.status === "SHORTLISTED") {
        await tx.application.update({
          where: { id: application.id },
          data: { status: "INTERVIEW" },
        });

        await tx.applicationHistory.create({
          data: {
            applicationId: application.id,
            oldStatus: application.status,
            newStatus: "INTERVIEW",
            changedBy: user.id,
            note: "Interview scheduled",
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: application.candidateId,
          title: "Interview Scheduled",
          message: `Your interview for ${application.job.title} has been scheduled.`,
          type: "INTERVIEW",
          link: "/candidate/interviews",
        },
      });

      return { ok: true, message: "Interview scheduled" };
    }, {
      isolationLevel: "Serializable",
    });

    if (!outcome.ok) return fail(outcome.message, 409);

    return reply({
      success: true,
      message: outcome.message,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return fail("Data changed. Refresh and try again.", 409);
    }

    console.error("Workspace action failed", error);
    return fail("Unable to complete request", 500);
  }
}
