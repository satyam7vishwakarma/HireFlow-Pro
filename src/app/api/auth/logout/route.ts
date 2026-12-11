import { NextRequest, NextResponse } from "next/server";

import {
  destroySession,
  isTrustedOrigin,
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

    await destroySession();

    return NextResponse.json(
      {
        success: true,
        message: "Logged out successfully",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Logout failed",
      },
      { status: 500 }
    );
  }
}