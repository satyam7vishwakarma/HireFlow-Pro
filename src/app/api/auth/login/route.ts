import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import {
  createSession,
  destroySession,
  isTrustedOrigin,
  safeUserSelect,
} from "@/lib/auth";

const DUMMY_HASH =
  "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxPHvBddIufFG4BQHxjXdYFZ5bK";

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

    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter valid login credentials",
        },
        { status: 400 }
      );
    }

    const { email, password } = result.data;

    const user = await prisma.user.findUnique({
      where: { email },

      select: {
        ...safeUserSelect,
        password: true,
      },
    });

    const passwordValid = await bcrypt.compare(
      password,
      user?.password || DUMMY_HASH
    );

    if (!user || !passwordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Your account is inactive or awaiting approval",
        },
        { status: 403 }
      );
    }

    await destroySession();

    await createSession(user.id);

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };

    const redirectTo =
      user.role === "ADMIN"
        ? "/admin"
        : user.role === "RECRUITER"
          ? "/recruiter"
          : "/candidate";

    return NextResponse.json(
      {
        success: true,
        message: "Login successful",
        user: safeUser,
        redirectTo,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    console.error("Login failed");

    return NextResponse.json(
      {
        success: false,
        message: "Login failed. Please try again.",
      },
      { status: 500 }
    );
  }
}