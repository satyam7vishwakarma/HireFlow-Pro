"use client";

import { motion, MotionConfig } from "motion/react";

import {
  Users,
  BriefcaseBusiness,
  FileText,
  CalendarDays,
  ShieldCheck,
  Bookmark,
  TrendingUp,
  CheckCircle2,
  Clock3,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

const icons = {
  users: Users,
  jobs: BriefcaseBusiness,
  applications: FileText,
  interviews: CalendarDays,
  approval: ShieldCheck,
  saved: Bookmark,
  hired: CheckCircle2,
  pending: Clock3,
};

export interface DashboardStat {
  label: string;
  value: number;
  icon: keyof typeof icons;
  color: "violet" | "cyan" | "emerald" | "amber";
  description: string;
}

interface DashboardOverviewProps {
  name: string;
  role: string;
  description: string;
  stats: DashboardStat[];
  activity: {
    title: string;
    description: string;
    status: string;
  }[];
}

const colors = {
  violet: "bg-violet-500/15 text-violet-400",
  cyan: "bg-cyan-500/15 text-cyan-400",
  emerald: "bg-emerald-500/15 text-emerald-400",
  amber: "bg-amber-500/15 text-amber-400",
};

export default function DashboardOverview({
  name,
  role,
  description,
  stats,
  activity,
}: DashboardOverviewProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-7">

        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/70 via-[#15152e] to-indigo-950/40 p-7 sm:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-violet-500/20 blur-[90px]" />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-300">
              <Sparkles size={15} />
              {role} Workspace
            </span>

            <h1 className="mt-5 text-3xl font-bold sm:text-4xl">
              Welcome, {name.split(" ")[0]}!
            </h1>

            <p className="mt-4 max-w-2xl leading-7 text-slate-400">
              {description}
            </p>

            <div className="mt-6 flex items-center gap-2 text-sm text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Account active
            </div>
          </div>
        </motion.section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = icons[stat.icon];

            return (
              <motion.article
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                className="glass rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${colors[stat.color]}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-slate-600"
                  />
                </div>

                <p className="mt-5 text-sm text-slate-400">
                  {stat.label}
                </p>

                <p className="mt-2 text-4xl font-bold tabular-nums">
                  {stat.value.toLocaleString("en-IN")}
                </p>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {stat.description}
                </p>
              </motion.article>
            );
          })}
        </div>

        <div className="grid gap-6 xl:grid-cols-3">

          <section className="glass rounded-2xl p-6 xl:col-span-2">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Recent Activity
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Latest updates from your workspace
                </p>
              </div>

              <Clock3 size={22} className="text-violet-400" />
            </div>

            {activity.length === 0 ? (
              <div className="flex min-h-60 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 p-6 text-center">
                <FileText size={40} className="mb-4 text-slate-600" />

                <h3 className="font-semibold">
                  No recent activity
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Your latest updates will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activity.map((item, index) => (
                  <div
                    key={index}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.025] p-4"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium">
                        {item.title}
                      </p>

                      <p className="mt-1 break-words text-xs text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
                      {item.status.replaceAll("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="glass rounded-2xl p-6">
            <div className="mb-6 flex items-center gap-3">
              <TrendingUp className="text-cyan-400" />

              <h2 className="text-lg font-bold">
                Workspace Summary
              </h2>
            </div>

            <div className="space-y-5">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center justify-between gap-3 border-b border-white/5 pb-4"
                >
                  <span className="text-sm text-slate-400">
                    {stat.label}
                  </span>

                  <span className="font-semibold">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <ShieldCheck size={17} />
                Authenticated workspace
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Statistics are retrieved from your database
                when this dashboard loads.
              </p>
            </div>
          </section>
        </div>
      </div>
    </MotionConfig>
  );
}