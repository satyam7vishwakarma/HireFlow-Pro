"use client";

import Link from "next/link";
import { motion, MotionConfig } from "motion/react";

import {
  ArrowRight,
  BriefcaseBusiness,
  Users,
  Sparkles,
  CalendarDays,
  ChartNoAxesCombined,
  ShieldCheck,
  CheckCircle2,
  Workflow,
  FileText,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: BriefcaseBusiness,
    title: "Smart Job Management",
    description:
      "Create, publish and manage job openings from one workspace.",
  },
  {
    icon: FileText,
    title: "Resume Matching",
    description:
      "Compare candidate skills with job requirements using keyword-based matching.",
  },
  {
    icon: Workflow,
    title: "Recruitment Pipeline",
    description:
      "Organize applications through every stage of the hiring process.",
  },
  {
    icon: CalendarDays,
    title: "Interview Scheduling",
    description:
      "Coordinate interviews and manage hiring schedules.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Hiring Analytics",
    description:
      "Understand recruitment performance with actionable insights.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Workspace",
    description:
      "Role-based accounts and secure authentication for hiring teams.",
  },
];

const pipeline = [
  { title: "Applied", count: 24, color: "bg-blue-400" },
  { title: "Screening", count: 16, color: "bg-violet-400" },
  { title: "Interview", count: 8, color: "bg-amber-400" },
  { title: "Hired", count: 4, color: "bg-emerald-400" },
];

export default function HomePage() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen overflow-hidden">
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080b14]/90 backdrop-blur-xl">
          <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-3"
            >
              <div className="rounded-xl bg-violet-600 p-2.5">
                <BriefcaseBusiness size={23} />
              </div>

              <span className="text-lg font-bold sm:text-xl">
                HireFlow
                <span className="text-violet-400"> Pro</span>
              </span>
            </Link>

            <div className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm text-slate-300 hover:text-white"
              >
                Sign in
              </Link>

              <Link
                href="/register"
                className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold hover:bg-violet-500"
              >
                Get started
              </Link>
            </div>
          </nav>
        </header>

        <section className="grid-background relative">
          <div className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-violet-700/15 blur-[130px]" />

          <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-24 text-center md:pt-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-sm text-violet-300"
            >
              <Sparkles size={16} />
              Next-generation recruitment platform
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mx-auto max-w-5xl text-5xl font-extrabold leading-tight tracking-tight md:text-7xl"
            >
              Hire smarter.
              <br />
              <span className="gradient-text">
                Build better teams.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto mt-7 max-w-2xl text-base leading-8 text-slate-400 md:text-lg"
            >
              Connect talented candidates with the right
              opportunities. Manage jobs, applications and
              interviews in one modern recruitment workspace.
            </motion.p>

            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link href="/register" className="primary-button">
                Get started
                <ArrowRight size={19} />
              </Link>

              <a
                href="#features"
                className="glass rounded-xl px-6 py-3.5 font-semibold"
              >
                Explore features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-5 text-sm text-slate-400">
              {[
                "Candidate accounts",
                "Recruiter workspace",
                "Secure authentication",
              ].map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-2"
                >
                  <CheckCircle2
                    size={16}
                    className="text-emerald-400"
                  />
                  {item}
                </span>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="glass mx-auto mt-16 max-w-5xl rounded-3xl p-4 text-left shadow-2xl md:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-violet-400">
                    Dashboard preview
                  </p>
                  <h2 className="mt-2 text-2xl font-bold">
                    Recruitment Overview
                  </h2>
                </div>

                <span className="rounded-full bg-white/5 px-4 py-2 text-xs text-slate-400">
                  Sample data
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  ["Total applicants", "52"],
                  ["Active jobs", "12"],
                  ["Interviews", "8"],
                  ["New hires", "4"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/10 bg-[#101322] p-5"
                  >
                    <p className="text-xs text-slate-400">
                      {label}
                    </p>
                    <p className="mt-3 text-3xl font-bold">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-[#101322] p-5">
                <h3 className="mb-5 font-semibold">
                  Hiring Pipeline
                </h3>

                <div className="space-y-5">
                  {pipeline.map((item) => (
                    <div key={item.title}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-400">
                          {item.title}
                        </span>
                        <span>{item.count}</span>
                      </div>

                      <div className="h-2 rounded-full bg-white/5">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${(item.count / 24) * 100}%`,
                          }}
                          transition={{
                            delay: 0.5,
                            duration: 0.8,
                          }}
                          className={`h-full rounded-full ${item.color}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24"
        >
          <div className="mb-12 text-center">
            <p className="font-semibold text-violet-400">
              PLATFORM FEATURES
            </p>

            <h2 className="mt-4 text-3xl font-bold md:text-5xl">
              Everything you need to hire
            </h2>

            <p className="mt-4 text-slate-400">
              Explore the planned capabilities of HireFlow Pro.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.07 }}
                className="glass rounded-2xl p-7 transition-colors hover:border-violet-500/50"
              >
                <div className="mb-6 inline-flex rounded-xl bg-violet-500/15 p-3 text-violet-400">
                  <feature.icon size={25} />
                </div>

                <h3 className="mb-3 text-xl font-bold">
                  {feature.title}
                </h3>

                <p className="leading-7 text-slate-400">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          className="mx-auto max-w-7xl scroll-mt-24 px-6 pb-24"
        >
          <h2 className="mb-12 text-center text-4xl font-bold">
            Built for both sides of hiring
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="glass rounded-3xl p-8">
              <Users
                size={36}
                className="mb-5 text-cyan-400"
              />

              <h3 className="text-2xl font-bold">
                For Candidates
              </h3>

              <p className="my-5 leading-7 text-slate-400">
                Discover opportunities, build your profile,
                upload your resume and track your applications.
              </p>

              <Link
                href="/register?role=CANDIDATE"
                className="primary-button"
              >
                Join as Candidate
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="glass rounded-3xl p-8">
              <BriefcaseBusiness
                size={36}
                className="mb-5 text-violet-400"
              />

              <h3 className="text-2xl font-bold">
                For Recruiters
              </h3>

              <p className="my-5 leading-7 text-slate-400">
                Manage job openings, discover talent and
                organize your recruitment workflow.
              </p>

              <Link
                href="/register?role=RECRUITER"
                className="primary-button"
              >
                Join as Recruiter
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 pb-20">
          <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/70 to-indigo-950/50 p-10 text-center md:p-16">
            <Zap
              size={35}
              className="mx-auto mb-5 text-violet-400"
            />

            <h2 className="text-3xl font-bold md:text-5xl">
              Your next opportunity starts here.
            </h2>

            <Link
              href="/register"
              className="primary-button mt-8"
            >
              Create your account
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>

        <footer className="border-t border-white/10 px-6 py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
            <span className="font-bold text-slate-300">
              HireFlow Pro
            </span>

            <span>
              © 2026 HireFlow Pro.
            </span>

            <span>Recruitment & Applicant Tracking</span>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}