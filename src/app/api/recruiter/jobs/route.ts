import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

import {
  getCurrentUser,
  isTrustedOrigin,
} from "@/lib/auth";

import {
  jobSchema,
  jobUpdateSchema,
  jobStatusSchema,
  jobStatuses,
  jobTypes,
  workModes,
} from "@/lib/jobValidation";

import type { Prisma } from "@/generated/prisma/client";

const headers = {
  "Cache-Control": "no-store",
};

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

async function authorizeRecruiter() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      error: fail("Authentication required", 401),
    };
  }

  if (user.role !== "RECRUITER") {
    return {
      user: null,
      error: fail("Recruiter access required", 403),
    };
  }

  return {
    user,
    error: null,
  };
}

function createSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

  return `${base || "job"}-${randomUUID()}`;
}

/* ==========================================
   GET RECRUITER JOBS
========================================== */

export async function GET(request: NextRequest) {
  try {
    const auth = await authorizeRecruiter();

    if (!auth.user) return auth.error;

    const recruiterId = auth.user.id;

    const params = request.nextUrl.searchParams;

    const search = (params.get("search") || "")
      .trim()
      .slice(0, 100);

    const status = params.get("status");

    const type = params.get("type");

    const workMode = params.get("workMode");

    const requestedPage = Number(params.get("page") || 1);

    const page = Number.isSafeInteger(requestedPage)
      ? Math.min(100000, Math.max(1, requestedPage))
      : 1;

    const limit = 9;

    const where: Prisma.JobWhereInput = {
      recruiterId,
    };

    if (search) {
      where.OR = [
        {
          title: {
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
        {
          company: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    const validStatus = jobStatuses.find(
      (item) => item === status
    );

    const validType = jobTypes.find(
      (item) => item === type
    );

    const validMode = workModes.find(
      (item) => item === workMode
    );

    if (validStatus) where.status = validStatus;
    if (validType) where.type = validType;
    if (validMode) where.workMode = validMode;

    const [
      jobs,
      total,
      totalJobs,
      openJobs,
      draftJobs,
      closedJobs,
    ] = await Promise.all([
      prisma.job.findMany({
        where,

        include: {
          _count: {
            select: {
              applications: true,
            },
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],

        skip: (page - 1) * limit,

        take: limit,
      }),

      prisma.job.count({ where }),

      prisma.job.count({
        where: { recruiterId },
      }),

      prisma.job.count({
        where: {
          recruiterId,
          status: "OPEN",
        },
      }),

      prisma.job.count({
        where: {
          recruiterId,
          status: "DRAFT",
        },
      }),

      prisma.job.count({
        where: {
          recruiterId,
          status: "CLOSED",
        },
      }),
    ]);

    return respond({
      success: true,
      jobs,

      stats: {
        totalJobs,
        openJobs,
        draftJobs,
        closedJobs,
      },

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Job retrieval failed", error);

    return fail("Unable to retrieve jobs", 500);
  }
}

/* ==========================================
   CREATE JOB
========================================== */

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const auth = await authorizeRecruiter();

    if (!auth.user) return auth.error;

    const body = await request.json().catch(() => null);

    const result = jobSchema.safeParse(body);

    if (!result.success) {
      return fail(
        result.error.issues[0]?.message || "Invalid job details",
        400
      );
    }

    const profile = await prisma.recruiterProfile.findUnique({
      where: {
        userId: auth.user.id,
      },
      select: {
        companyName: true,
      },
    });

    if (!profile) {
      return fail("Complete your company profile first", 400);
    }

    const { deadline, ...data } = result.data;

    const job = await prisma.job.create({
      data: {
        ...data,

        recruiterId: auth.user.id,

        company: profile.companyName,

        slug: createSlug(data.title),

        currency: "INR",

        deadline: deadline ? new Date(deadline) : null,
      },
    });

    return respond({
      success: true,
      message: "Job created successfully",
      job,
    }, 201);
  } catch (error) {
    console.error("Job creation failed", error);

    return fail("Unable to create job", 500);
  }
}

/* ==========================================
   UPDATE JOB DETAILS
========================================== */

export async function PUT(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const auth = await authorizeRecruiter();

    if (!auth.user) return auth.error;

    const body = await request.json().catch(() => null);

    const result = jobUpdateSchema.safeParse(body);

    if (!result.success) {
      return fail(
        result.error.issues[0]?.message || "Invalid job details",
        400
      );
    }

    const { id, job } = result.data;

    const { deadline, ...data } = job;

    const updated = await prisma.job.updateMany({
      where: {
        id,
        recruiterId: auth.user.id,
      },

      data: {
        ...data,
        deadline: deadline ? new Date(deadline) : null,
      },
    });

    if (updated.count !== 1) {
      return fail("Job not found", 404);
    }

    return respond({
      success: true,
      message: "Job updated successfully",
    });
  } catch (error) {
    console.error("Job update failed", error);

    return fail("Unable to update job", 500);
  }
}

/* ==========================================
   PUBLISH / PAUSE / CLOSE JOB
========================================== */

export async function PATCH(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const auth = await authorizeRecruiter();

    if (!auth.user) return auth.error;

    const body = await request.json().catch(() => null);

    const result = jobStatusSchema.safeParse(body);

    if (!result.success) {
      return fail("Invalid job status", 400);
    }

    const { id, status } = result.data;

    const updated = await prisma.job.updateMany({
      where: {
        id,
        recruiterId: auth.user.id,

        ...(status === "OPEN"
          ? {
              OR: [
                { deadline: null },
                { deadline: { gt: new Date() } },
              ],
            }
          : {}),
      },

      data: { status },
    });

    if (updated.count !== 1) {
      return fail(
        "Job not found or application deadline has expired",
        409
      );
    }

    return respond({
      success: true,
      message: `Job status changed to ${status.toLowerCase()}`,
    });
  } catch (error) {
    console.error("Job status update failed", error);

    return fail("Unable to update job status", 500);
  }
}