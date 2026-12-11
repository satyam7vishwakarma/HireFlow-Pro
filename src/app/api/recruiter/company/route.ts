import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isTrustedOrigin } from "@/lib/auth";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

const websiteSchema = z.string().trim().max(500).refine((value) => {
  if (!value) return true;

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Enter a valid HTTPS website");

const companySchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  website: websiteSchema,
  industry: z.string().trim().max(120),
  companySize: z.string().trim().max(60),
  description: z.string().trim().max(3000),
  location: z.string().trim().max(150),
});

const profileSelect = {
  companyName: true,
  website: true,
  industry: true,
  companySize: true,
  description: true,
  location: true,
} as const;

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return reply({ success: false, message: "Authentication required" }, 401);
    }

    if (user.role !== "RECRUITER") {
      return reply({ success: false, message: "Access denied" }, 403);
    }

    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId: user.id },
      select: profileSelect,
    });

    return reply({ success: true, profile });
  } catch (error) {
    console.error("Company profile retrieval failed", error);

    return reply({
      success: false,
      message: "Unable to load company profile",
    }, 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return reply({ success: false, message: "Request not allowed" }, 403);
    }

    const user = await getCurrentUser();

    if (!user) {
      return reply({ success: false, message: "Authentication required" }, 401);
    }

    if (user.role !== "RECRUITER") {
      return reply({ success: false, message: "Access denied" }, 403);
    }

    const result = companySchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!result.success) {
      return reply({
        success: false,
        message: result.error.issues[0]?.message || "Invalid profile",
      }, 400);
    }

    const profile = await prisma.recruiterProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        ...result.data,
      },
      update: result.data,
      select: profileSelect,
    });

    return reply({
      success: true,
      message: "Company profile updated successfully",
      profile,
    });
  } catch (error) {
    console.error("Company profile update failed", error);

    return reply({
      success: false,
      message: "Unable to update company profile",
    }, 500);
  }
}