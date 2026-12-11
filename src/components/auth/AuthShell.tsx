"use client";

import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default function AuthShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="grid min-h-screen lg:grid-cols-2">
        <aside className="grid-background relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[#0c1020] p-12 lg:flex">
          <div className="pointer-events-none absolute left-0 top-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />

          <Link
            href="/"
            className="relative flex items-center gap-3 text-2xl font-bold"
          >
            <span className="rounded-xl bg-violet-600 p-3">
              <BriefcaseBusiness size={25} />
            </span>
            HireFlow
            <span className="text-violet-400">Pro</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, x: -25 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-4 py-2 text-sm text-violet-300">
              <Sparkles size={16} />
              The future of recruitment
            </div>

            <h1 className="text-5xl font-extrabold leading-tight xl:text-6xl">
              Great talent.
              <br />
              <span className="gradient-text">
                Greater possibilities.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
              Your modern workspace for discovering
              opportunities and building exceptional teams.
            </p>

            <div className="mt-10 space-y-5">
              <div className="flex items-center gap-4">
                <Users className="text-violet-400" />
                Candidate and recruiter workspaces
              </div>

              <div className="flex items-center gap-4">
                <ShieldCheck className="text-emerald-400" />
                Secure account authentication
              </div>
            </div>
          </motion.div>

          <p className="relative text-sm text-slate-500">
            HireFlow Pro — Recruitment Platform
          </p>
        </aside>

        <section className="relative flex min-h-screen items-center justify-center px-5 py-20 sm:px-10">
          <Link
            href="/"
            className="absolute left-6 top-6 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to home
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md"
          >
            {children}
          </motion.div>
        </section>
      </main>
    </MotionConfig>
  );
}