"use client";

-"use client";

import { useState, type ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import toast from "react-hot-toast";

import {
  BriefcaseBusiness,
  LayoutDashboard,
  Users,
  UserRound,
  FileText,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Bookmark,
  Search,
  Workflow,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/lib/authorization";

interface DashboardUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface DashboardShellProps {
  user: DashboardUser;
  children: ReactNode;
}

interface NavigationItem {
  label: string;
  icon: LucideIcon;
  href?: string;
}

const navigation: Record<UserRole, NavigationItem[]> = {
  ADMIN: [
    {
      label: "Overview",
      icon: LayoutDashboard,
      href: "/admin",
    },
    {
      label: "User Management",
      icon: Users,
      href: "/admin/users",
    },
    {
      label: "All Jobs",
      icon: BriefcaseBusiness, href: "/admin/jobs" },
    {
      label: "Applications",
      icon: FileText, href: "/admin/applications" },
    {
      label: "Analytics",
      icon: ChartNoAxesCombined, href: "/admin/analytics" },
    {
      label: "Settings",
      icon: Settings, href: "/admin/settings" },
  ],

  RECRUITER: [
    {
      label: "Overview",
      icon: LayoutDashboard,
      href: "/recruiter",
    },
    {
      label: "Manage Jobs",
      icon: BriefcaseBusiness,
      href: "/recruiter/jobs",
    },
    {
      label: "Applicants",
      icon: Users, href: "/recruiter/applicants" },
    {
      label: "Recruitment Pipeline",
      icon: Workflow, href: "/recruiter/pipeline" },
    {
      label: "Interviews",
      icon: CalendarDays, href: "/recruiter/interviews" },
    {
      label: "Analytics",
      icon: ChartNoAxesCombined, href: "/recruiter/analytics" },
    {
      label: "Company Profile",
      icon: Settings, href: "/recruiter/company" },
  ],

  CANDIDATE: [
    {
      label: "Overview",
      icon: LayoutDashboard,
      href: "/candidate",
    },
    {
      label: "Find Jobs",
      icon: Search,
      href: "/candidate/jobs",
    },
    {
      label: "My Applications",
      icon: FileText,
      href: "/candidate/applications",
    },
    {
      label: "Saved Jobs",
      icon: Bookmark,
      href: "/candidate/saved-jobs",
    },
    {
      label: "My Resume",
      icon: FileText, href: "/candidate/resume" },
    {
      label: "Interviews",
      icon: CalendarDays, href: "/candidate/interviews" },
    {
      label: "My Profile",
      icon: UserRound, href: "/candidate/profile" },
  ],
};

export default function DashboardShell({
  user,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const roleLabel =
    user.role.charAt(0) +
    user.role.slice(1).toLowerCase();

  const pageTitle =
    navigation[user.role].find(
      (item) => item.href === pathname
    )?.label || "Dashboard";

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Logout failed");
      }

      toast.success("Logged out successfully");

      window.location.replace("/login");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Logout failed"
      );

      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080b14]">

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0d1120] transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-600 p-2.5">
              <BriefcaseBusiness size={22} />
            </div>

            <span className="text-xl font-bold">
              HireFlow
              <span className="text-violet-400"> Pro</span>
            </span>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <div className="mx-4 mt-6 rounded-xl border border-violet-500/20 bg-violet-500/10 p-4">
          <p className="text-xs uppercase tracking-widest text-violet-400">
            Workspace
          </p>

          <p className="mt-2 flex items-center gap-2 font-semibold">
            {user.role === "ADMIN" && (
              <ShieldCheck
                size={17}
                className="text-violet-400"
              />
            )}

            {roleLabel} Panel
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Main Menu
          </p>

          <div className="space-y-1">
            {navigation[user.role].map((item) => {
              const active = item.href === pathname;
              const Icon = item.icon;

              return item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-violet-600/15 text-violet-300"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={() =>
                    toast(`${item.label} is coming soon`)
                  }
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
                >
                  <Icon size={19} />

                  <span className="flex-1">
                    {item.label}
                  </span>

                  <span className="text-[9px] uppercase text-slate-600">
                    Soon
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
          >
            {loggingOut ? (
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
            ) : (
              <LogOut size={19} />
            )}

            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 lg:ml-64">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-white/10 bg-[#0d1120]/95 px-4 backdrop-blur-xl sm:px-7">

          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden"
            >
              <Menu size={25} />
            </button>

            <div>
              <h2 className="font-semibold sm:text-lg">
                {pageTitle}
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                {roleLabel} workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => window.location.assign("/notifications")}
              className="rounded-xl border border-white/10 p-3 text-slate-400 hover:text-white"
            >
              <Bell size={20} />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                onClick={() =>
                  setProfileOpen(!profileOpen)
                }
                className="flex items-center gap-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 font-bold">
                  {initials}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-36 truncate text-sm font-semibold">
                    {user.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {roleLabel}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className="hidden text-slate-400 sm:block"
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 w-64 rounded-2xl border border-white/10 bg-[#151827] p-4 shadow-2xl">
                  <p className="truncate font-semibold">
                    {user.name}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    {user.email}
                  </p>

                  <div className="my-4 border-t border-white/10" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-3 rounded-lg p-2 text-sm text-red-400 hover:bg-red-500/10"
                  >
                    <LogOut size={17} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 sm:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
