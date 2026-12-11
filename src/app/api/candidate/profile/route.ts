import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isTrustedOrigin } from "@/lib/auth";
import { getSupabaseAdmin, resumeBucket } from "@/lib/supabaseAdmin";

const headers = {
  "Cache-Control": "no-store",
};

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}

function fail(message: string, status: number) {
  return reply({ success: false, message }, status);
}

const linkSchema = z.string().trim().max(500).refine((value) => {
  if (!value) return true;

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Enter a valid HTTPS URL");

const profileSchema = z.object({
  headline: z.string().trim().max(150),
  bio: z.string().trim().max(3000),
  location: z.string().trim().max(150),
  education: z.string().trim().max(500),
  experience: z.number().int().min(0).max(50),
  skills: z.array(z.string().trim().min(1).max(60)).max(50),
  linkedin: linkSchema,
  github: linkSchema,
  portfolio: linkSchema,
});

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) return fail("Authentication required", 401);
    if (user.role !== "CANDIDATE") return fail("Access denied", 403);

    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: user.id },
      select: {
        headline: true,
        bio: true,
        location: true,
        education: true,
        experience: true,
        skills: true,
        linkedin: true,
        github: true,
        portfolio: true,
        resumeUrl: true,
      },
    });

    if (request.nextUrl.searchParams.get("download") === "1") {
      const path = profile?.resumeUrl;

      if (!path || !path.startsWith(`${user.id}/`)) {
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
          "Content-Disposition": 'attachment; filename="resume.pdf"',
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    if (!profile) {
      return reply({
        success: true,
        profile: null,
        hasResume: false,
      });
    }

    const { resumeUrl, ...details } = profile;

    return reply({
      success: true,
      profile: details,
      hasResume: Boolean(resumeUrl),
    });
  } catch (error) {
    console.error("Profile retrieval failed", error);
    return fail("Unable to load profile", 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const user = await getCurrentUser();

    if (!user) return fail("Authentication required", 401);
    if (user.role !== "CANDIDATE") return fail("Access denied", 403);

    const result = profileSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!result.success) {
      return fail(
        result.error.issues[0]?.message || "Invalid profile",
        400
      );
    }

    const data = {
      ...result.data,
      skills: Array.from(
        new Map(
          result.data.skills.map((skill) => [
            skill.toLowerCase(),
            skill,
          ])
        ).values()
      ),
    };

    await prisma.candidateProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        ...data,
      },
      update: data,
    });

    return reply({
      success: true,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("Profile update failed", error);
    return fail("Unable to update profile", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request)) {
      return fail("Request not allowed", 403);
    }

    const user = await getCurrentUser();

    if (!user) return fail("Authentication required", 401);
    if (user.role !== "CANDIDATE") return fail("Access denied", 403);

    const maxSize = 4 * 1024 * 1024;

    const length = Number(request.headers.get("content-length") || 0);

    if (length > maxSize + 65536) {
      return fail("Maximum resume size is 4 MB", 413);
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("resume");

    if (!(file instanceof File)) {
      return fail("Select a PDF resume", 400);
    }

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return fail("Only PDF resumes are allowed", 400);
    }

    if (!file.size || file.size > maxSize) {
      return fail("Maximum resume size is 4 MB", 413);
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (buffer.subarray(0, 5).toString() !== "%PDF-") {
      return fail("Invalid PDF file", 400);
    }

    const path = `${user.id}/${randomUUID()}.pdf`;

    const storage = getSupabaseAdmin().storage.from(resumeBucket);

    const { error } = await storage.upload(path, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });

    if (error) {
      console.error("Resume upload failed", error.message);
      return fail("Unable to upload resume", 500);
    }

    try {
      await prisma.candidateProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          resumeUrl: path,
        },
        update: {
          resumeUrl: path,
          resumeText: null,
        },
      });
    } catch (error) {
      await storage.remove([path]);
      throw error;
    }

    return reply({
      success: true,
      message: "Resume uploaded successfully",
    });
  } catch (error) {
    console.error("Resume upload failed", error);
    return fail("Unable to upload resume", 500);
  }
}