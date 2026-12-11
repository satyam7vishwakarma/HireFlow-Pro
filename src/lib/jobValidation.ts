import { z } from "zod";

export const jobStatuses = [
  "DRAFT",
  "OPEN",
  "PAUSED",
  "CLOSED",
] as const;

export const jobTypes = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "FREELANCE",
] as const;

export const workModes = [
  "ONSITE",
  "REMOTE",
  "HYBRID",
] as const;

export const jobSchema = z
  .object({
    title: z.string().trim().min(3).max(120),

    description: z.string().trim().min(20).max(10000),

    requirements: z.string().trim().min(10).max(10000),

    responsibilities: z.string().trim().max(10000),

    location: z.string().trim().min(2).max(150),

    type: z.enum(jobTypes),

    workMode: z.enum(workModes),

    status: z.enum(jobStatuses),

    skills: z
      .array(z.string().trim().min(1).max(60))
      .min(1, "Add at least one required skill")
      .max(30)
      .transform((skills) => [...new Set(skills)]),

    experienceMin: z.number().int().min(0).max(50),

    experienceMax: z.number().int().min(0).max(50).nullable(),

    salaryMin: z.number().int().min(0).max(1000000000).nullable(),

    salaryMax: z.number().int().min(0).max(1000000000).nullable(),

    openings: z.number().int().min(1).max(10000),

    deadline: z.iso.datetime().nullable(),
  })
  .superRefine((data, ctx) => {
    if (
      data.experienceMax !== null &&
      data.experienceMax < data.experienceMin
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["experienceMax"],
        message: "Maximum experience cannot be below minimum experience",
      });
    }

    if (
      data.salaryMin !== null &&
      data.salaryMax !== null &&
      data.salaryMax < data.salaryMin
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["salaryMax"],
        message: "Maximum salary cannot be below minimum salary",
      });
    }

    if (
      data.status === "OPEN" &&
      data.deadline &&
      new Date(data.deadline).getTime() <= Date.now()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["deadline"],
        message: "Open jobs must have a future deadline",
      });
    }
  });

export const jobUpdateSchema = z.object({
  id: z.string().min(1).max(100),
  job: jobSchema,
});

export const jobStatusSchema = z.object({
  id: z.string().min(1).max(100),
  status: z.enum(jobStatuses),
});