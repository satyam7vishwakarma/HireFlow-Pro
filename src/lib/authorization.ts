import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export type UserRole =
  | "ADMIN"
  | "RECRUITER"
  | "CANDIDATE";

export function getDashboardPath(role: UserRole) {
  switch (role) {
    case "ADMIN":
      return "/admin";

    case "RECRUITER":
      return "/recruiter";

    case "CANDIDATE":
      return "/candidate";
  }
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireRole(role: UserRole) {
  const user = await requireUser();

  if (user.role !== role) {
    redirect(getDashboardPath(user.role));
  }

  return user;
}