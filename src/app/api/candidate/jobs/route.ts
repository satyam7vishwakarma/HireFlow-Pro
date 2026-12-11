import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, isTrustedOrigin } from "@/lib/auth";

import {
  jobTypes,
  workModes,
} from "@/lib/jobValidation";

import type { Prisma } from "@/generated/prisma/client";

const headers = {
  "Cache-Control": "no-store",
};

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("apply"),
    jobId: z.string().min(1).max(100),
    coverLetter: z.string().trim().max(5000).optional(),
  }),

  z.object({
    action: z.literal("save"),
    jobId: z.string().min(1).max(100),
  }),

  z.object({
    action: z.literal("unsave"),
    jobId: z.string().min(1).max(100),
  }),
]);

function respond(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers,
  });
}

function fail(message: string, status: number) {
  return respond({
    success: false,
    message,
  }, status);
}

function availableJobs(): Prisma.JobWhereInput {
  return {
    status: "OPEN",

    recruiter: {
      isActive: true,
      role: "RECRUITER",
    },

    OR: [
      { deadline: null },
      { deadline: { gt: new Date() } },
    ],
  };
}

function jobSelect(userId: string) {
  return {
    id: true,
    title: true,
    company: true,
    description: true,
    requirements: true,
    responsibilities: true,
    location: true,
    type: true,
    workMode: true,
    status: true,
    skills: true,
    salaryMin: true,
    salaryMax: true,
    currency: true,
    experienceMin: true,
    experienceMax: true,
    openings: true,
    deadline: true,
    createdAt: true,

    recruiter: {
      select: {
        isActive: true,
      },
    },

    savedJobs: {
      where: { userId },
      select: { id: true },
    },

    applications: {
      where: { candidateId: userId },

      select: {
        id: true,
        status: true,
        createdAt: true,
        matchScore: true,
      },
    },
  } satisfies Prisma.JobSelect;
}

/* ==========================================
   GET JOBS / SAVED JOBS / APPLICATIONS
========================================== */

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return fail("Authentication required", 401);
    }

    if (user.role !== "CANDIDATE") {
      return fail("Candidate access required", 403);
    }

    const params = request.nextUrl.searchParams;

    const mode = params.get("mode") || "browse";

    if (!["browse", "saved", "applications"].includes(mode)) {
      return fail("Invalid view", 400);
    }

    const search = (params.get("search") || "")
      .trim()
      .slice(0, 100);

    const type = jobTypes.find(
      (item) => item === params.get("type")
    );

    const workMode = workModes.find(
      (item) => item === params.get("workMode")
    );

    const requestedPage = Number(params.get("page") || 1);

    const page = Number.isSafeInteger(requestedPage)
      ? Math.min(100000, Math.max(1, requestedPage))
      : 1;

    const limit = 12;

    const filters: Prisma.JobWhereInput[] = [];

    if (mode === "browse") {
      filters.push(availableJobs());
    }

    if (mode === "saved") {
      filters.push({
        savedJobs: {
          some: { userId: user.id },
        },
      });
    }

    if (mode === "applications") {
      filters.push({
        applications: {
          some: { candidateId: user.id },
        },
      });
    }

    if (search) {
      filters.push({
        OR: [
          {
            title: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            company: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            location: {
              contains: search,
              mode: "insensitive",
            },
          },
        ],
      });
    }

    if (type) filters.push({ type });
    if (workMode) filters.push({ workMode });

    const where: Prisma.JobWhereInput = {
      AND: filters,
    };

    const [
      jobs,
      total,
      available,
      saved,
      applied,
      shortlisted,
    ] = await Promise.all([
      prisma.job.findMany({
        where,

        select: jobSelect(user.id),

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],

        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.job.count({ where }),

      prisma.job.count({
        where: availableJobs(),
      }),

      prisma.savedJob.count({
        where: { userId: user.id },
      }),

      prisma.application.count({
        where: { candidateId: user.id },
      }),

      prisma.application.count({
        where: {
          candidateId: user.id,

          status: {
            in: [
              "SHORTLISTED",
              "INTERVIEW",
              "OFFERED",
              "HIRED",
            ],
          },
        },
      }),
    ]);

    return respond({
      success: true,

      jobs: jobs.map((job) => {
        const {
          recruiter,
          savedJobs,
          applications,
          ...details
        } = job;

        return {
          ...details,

          isSaved: savedJobs.length > 0,

          application: applications[0] || null,

          isAvailable:
            job.status === "OPEN" &&
            recruiter.isActive &&
            (!job.deadline ||
              job.deadline.getTime() > Date.now()),
        };
      }),

      stats: {
        available,
        saved,
        applied,
        shortlisted,
      },

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(
          1,
          Math.ceil(total / limit)
        ),
      },
    });
  } catch (error) {
    console.error("Candidate jobs retrieval failed", error);

    return fail("Unable to retrieve jobs", 500);
  }
}

/* ==========================================
   APPLY / SAVE / UNSAVE JOB
========================================== */

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const user = await getCurrentUser();

    if (!user) {
      return fail("Authentication required", 401);
    }

    if (user.role !== "CANDIDATE") {
      return fail("Candidate access required", 403);
    }

    const body = await request.json().catch(() => null);

    const result = actionSchema.safeParse(body);

    if (!result.success) {
      return fail("Invalid request", 400);
    }

    const data = result.data;

    if (data.action === "unsave") {
      await prisma.savedJob.deleteMany({
        where: {
          userId: user.id,
          jobId: data.jobId,
        },
      });

      return respond({
        success: true,
        message: "Job removed from saved jobs",
      });
    }

    if (data.action === "save") {
      const job = await prisma.job.findFirst({
        where: {
          id: data.jobId,
          ...availableJobs(),
        },
        select: { id: true },
      });

      if (!job) {
        return fail("Job is no longer available", 404);
      }

      await prisma.savedJob.upsert({
        where: {
          userId_jobId: {
            userId: user.id,
            jobId: job.id,
          },
        },

        create: {
          userId: user.id,
          jobId: job.id,
        },

        update: {},
      });

      return respond({
        success: true,
        message: "Job saved successfully",
      });
    }

    /* ==========================================
       SUBMIT APPLICATION
    ========================================== */

    const outcome = await prisma.$transaction(
      async (tx) => {
        const candidate = await tx.user.findFirst({
          where: {
            id: user.id,
            role: "CANDIDATE",
            isActive: true,
          },
          select: { id: true },
        });

        if (!candidate) {
          return {
            success: false as const,
            status: 403,
            message: "Candidate account is unavailable",
          };
        }

        const job = await tx.job.findFirst({
          where: {
            id: data.jobId,
            ...availableJobs(),
          },

          select: {
            id: true,
            title: true,
            recruiterId: true,
          },
        });

        if (!job) {
          return {
            success: false as const,
            status: 404,
            message: "Job is no longer accepting applications",
          };
        }

        const existing = await tx.application.findUnique({
          where: {
            jobId_candidateId: {
              jobId: job.id,
              candidateId: user.id,
            },
          },

          select: { id: true },
        });

        if (existing) {
          return {
            success: false as const,
            status: 409,
            message: "You have already applied for this job",
          };
        }

        const profile = await tx.candidateProfile.findUnique({
          where: {
            userId: user.id,
          },

          select: {
            resumeUrl: true,
          },
        });

        const application = await tx.application.create({
          data: {
            jobId: job.id,
            candidateId: user.id,
            status: "APPLIED",
            coverLetter: data.coverLetter || null,
            resumeUrl: profile?.resumeUrl || null,
          },

          select: {
            id: true,
            status: true,
            createdAt: true,
          },
        });

        await tx.applicationHistory.create({
          data: {
            applicationId: application.id,
            newStatus: "APPLIED",
            changedBy: user.id,
            note: "Application submitted by candidate",
          },
        });

        await tx.notification.create({
          data: {
            userId: job.recruiterId,
            title: "New Job Application",
            message: `A candidate applied for ${job.title}`,
            type: "APPLICATION",
            link: "/recruiter/applicants",
          },
        });

        return {
          success: true as const,
          application,
        };
      },

      {
        isolationLevel: "Serializable",
      }
    );

    if (!outcome.success) {
      return fail(outcome.message, outcome.status);
    }

    return respond({
      success: true,
      message: "Application submitted successfully",
      application: outcome.application,
    }, 201);

  } catch (error) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? error.code
        : null;

    if (code === "P2002") {
      return fail(
        "This job has already been saved or applied for. Please refresh.",
        409
      );
    }

    if (code === "P2034") {
      return fail(
        "Job details changed. Please refresh and try again.",
        409
      );
    }

    console.error("Candidate job action failed", error);

    return fail("Unable to complete request", 500);
  }
}