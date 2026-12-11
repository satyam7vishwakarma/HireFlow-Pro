import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  isTrustedOrigin,
} from "@/lib/auth";

import type { Prisma } from "@/generated/prisma/client";

const headers = {
  "Cache-Control": "no-store",
};

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,

  recruiterProfile: {
    select: {
      companyName: true,
    },
  },
} as const;

const updateSchema = z.object({
  userId: z.string().min(1).max(100),
  isActive: z.boolean(),
});

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status, headers }
  );
}

/* ==========================================
   GET ALL USERS
========================================== */

export async function GET(request: NextRequest) {
  try {
    const admin = await getCurrentUser();

    if (!admin) {
      return errorResponse("Authentication required", 401);
    }

    if (admin.role !== "ADMIN") {
      return errorResponse("Admin access required", 403);
    }

    const params = request.nextUrl.searchParams;

    const search = (params.get("search") || "")
      .trim()
      .slice(0, 100);

    const role = params.get("role") || "ALL";

    const status = params.get("status") || "ALL";

    const requestedPage = Number(params.get("page") || "1");

    const page = Number.isSafeInteger(requestedPage)
      ? Math.min(100000, Math.max(1, requestedPage))
      : 1;

    const limit = 10;

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          email: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (
      role === "ADMIN" ||
      role === "RECRUITER" ||
      role === "CANDIDATE"
    ) {
      where.role = role;
    }

    if (status === "ACTIVE") {
      where.isActive = true;
    }

    if (status === "INACTIVE") {
      where.isActive = false;
    }

    const [
      users,
      total,
      totalUsers,
      candidates,
      recruiters,
      inactiveRecruiters,
    ] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.user.count({ where }),

      prisma.user.count(),

      prisma.user.count({
        where: {
          role: "CANDIDATE",
        },
      }),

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
    ]);

    return NextResponse.json(
      {
        success: true,
        users,

        stats: {
          totalUsers,
          candidates,
          recruiters,
          inactiveRecruiters,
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
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin user retrieval failed", error);

    return errorResponse(
      "Unable to retrieve users",
      500
    );
  }
}

/* ==========================================
   ACTIVATE / DEACTIVATE USER
========================================== */

export async function PATCH(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return errorResponse("Request not allowed", 403);
    }

    const admin = await getCurrentUser();

    if (!admin) {
      return errorResponse("Authentication required", 401);
    }

    if (admin.role !== "ADMIN") {
      return errorResponse("Admin access required", 403);
    }

    const body = await request.json().catch(() => null);

    const result = updateSchema.safeParse(body);

    if (!result.success) {
      return errorResponse("Invalid request", 400);
    }

    const { userId, isActive } = result.data;

    if (userId === admin.id) {
      return errorResponse(
        "You cannot modify your own account",
        403
      );
    }

    const target = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!target) {
      return errorResponse("User not found", 404);
    }

    if (target.role === "ADMIN") {
      return errorResponse(
        "Admin accounts cannot be modified here",
        403
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const change = await tx.user.updateMany({
          where: {
            id: userId,
            role: {
              in: ["CANDIDATE", "RECRUITER"],
            },
          },
          data: {
            isActive,
          },
        });

        if (change.count !== 1) {
          return null;
        }

        if (!isActive) {
          await tx.session.deleteMany({
            where: {
              userId,
            },
          });
        }

        return tx.user.findUnique({
          where: {
            id: userId,
          },
          select: userSelect,
        });
      }
    );

    if (!updated) {
      return errorResponse(
        "Account could not be updated",
        409
      );
    }

    return NextResponse.json(
      {
        success: true,

        message: isActive
          ? "Account activated successfully"
          : "Account deactivated successfully",

        user: updated,
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin account update failed", error);

    return errorResponse(
      "Unable to update account",
      500
    );
  }
}