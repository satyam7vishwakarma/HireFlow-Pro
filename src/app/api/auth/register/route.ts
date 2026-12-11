import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import {
  isTrustedOrigin,
  safeUserSelect,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          message: "Request not allowed",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            result.error.issues[0]?.message ||
            "Invalid registration details",
        },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      password,
      role,
      companyName,
    } = result.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Unable to register with this email",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const isRecruiter = role === "RECRUITER";

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        isActive: !isRecruiter,

        ...(isRecruiter
          ? {
              recruiterProfile: {
                create: {
                  companyName: companyName!,
                },
              },
            }
          : {
              candidateProfile: {
                create: {},
              },
            }),
      },

      select: safeUserSelect,
    });

    return NextResponse.json(
      {
        success: true,

        message: isRecruiter
          ? "Registration successful. Awaiting admin approval."
          : "Registration successful. Please sign in.",

        pendingApproval: isRecruiter,

        user,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Unable to register with this email",
        },
        { status: 409 }
      );
    }

    console.error("Registration failed");

    return NextResponse.json(
      {
        success: false,
        message: "Registration failed. Please try again.",
      },
      { status: 500 }
    );
  }
}