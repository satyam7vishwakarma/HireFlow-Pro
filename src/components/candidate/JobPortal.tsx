"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import {
  BriefcaseBusiness,
  Search,
  Bookmark,
  BookmarkCheck,
  MapPin,
  Clock3,
  IndianRupee,
  Users,
  FileText,
  CheckCircle2,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";

export type PortalMode =
  | "browse"
  | "saved"
  | "applications";

interface Application {
  id: string;
  status: string;
  createdAt: string;
  matchScore: number | null;
}

interface Job {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements: string;
  responsibilities: string | null;
  location: string;
  type: string;
  workMode: string;
  status: string;
  skills: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  experienceMin: number;
  experienceMax: number | null;
  openings: number;
  deadline: string | null;
  createdAt: string;
  isSaved: boolean;
  isAvailable: boolean;
  application: Application | null;
}

const pageContent = {
  browse: {
    title: "Find Your Dream Job",
    description:
      "Discover opportunities that match your skills and career goals.",
  },

  saved: {
    title: "Saved Jobs",
    description:
      "Keep track of opportunities you are interested in.",
  },

  applications: {
    title: "My Applications",
    description:
      "Track your applications and recruitment progress.",
  },
};

const statusColors: Record<string, string> = {
  APPLIED: "bg-blue-500/10 text-blue-400",
  SCREENING: "bg-cyan-500/10 text-cyan-400",
  SHORTLISTED: "bg-violet-500/10 text-violet-400",
  INTERVIEW: "bg-amber-500/10 text-amber-400",
  OFFERED: "bg-emerald-500/10 text-emerald-400",
  HIRED: "bg-emerald-500/15 text-emerald-300",
  REJECTED: "bg-red-500/10 text-red-400",
  WITHDRAWN: "bg-slate-500/10 text-slate-400",
};

function label(value: string) {
  return value.replaceAll("_", " ");
}

function salary(job: Job) {
  const format = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: job.currency || "INR",
      maximumFractionDigits: 0,
    }).format(value);

  if (job.salaryMin !== null && job.salaryMax !== null) {
    return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
  }

  if (job.salaryMin !== null) {
    return `From ${format(job.salaryMin)}`;
  }

  if (job.salaryMax !== null) {
    return `Up to ${format(job.salaryMax)}`;
  }

  return "Not disclosed";
}

function ApplicationBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
        statusColors[status] ||
        "bg-slate-500/10 text-slate-400"
      }`}
    >
      {label(status)}
    </span>
  );
}

export default function JobPortal({
  mode,
}: {
  mode: PortalMode;
}) {
  const [jobs, setJobs] = useState<Job[]>([]);

  const [stats, setStats] = useState({
    available: 0,
    saved: 0,
    applied: 0,
    shortlisted: 0,
  });

  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [workMode, setWorkMode] = useState("ALL");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [selected, setSelected] = useState<Job | null>(null);
  const [coverLetter, setCoverLetter] = useState("");

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          mode,
          search,
          type,
          workMode,
          page: String(page),
        });

        const response = await fetch(
          `/api/candidate/jobs?${params}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load jobs");
        }

        if (controller.signal.aborted) return;

        setJobs(data.jobs);
        setStats(data.stats);
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);

        if (page > data.pagination.totalPages) {
          setPage(data.pagination.totalPages);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        setJobs([]);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load jobs"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, search, type, workMode, page, refresh]);

  function openDetails(job: Job) {
    setSelected(job);
    setCoverLetter("");
  }

  function closeDetails() {
    if (busy) return;

    setSelected(null);
    setCoverLetter("");
  }

  async function performAction(
    job: Job,
    action: "save" | "unsave" | "apply"
  ) {
    if (busy) return;

    if (
      action === "apply" &&
      !window.confirm(`Apply for ${job.title} at ${job.company}?`)
    ) {
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/candidate/jobs", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          action,
          jobId: job.id,

          ...(action === "apply"
            ? { coverLetter }
            : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Request failed");
      }

      toast.success(data.message);

      if (action === "apply") {
        setSelected(null);
        setCoverLetter("");
      } else {
        setSelected((previous) =>
          previous?.id === job.id
            ? {
                ...previous,
                isSaved: action === "save",
              }
            : previous
        );
      }

      setRefresh((value) => value + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Request failed"
      );
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    {
      label: "Available Jobs",
      value: stats.available,
      icon: BriefcaseBusiness,
      color: "bg-violet-500/15 text-violet-400",
      href: "/candidate/jobs",
    },

    {
      label: "Saved Jobs",
      value: stats.saved,
      icon: Bookmark,
      color: "bg-blue-500/15 text-blue-400",
      href: "/candidate/saved-jobs",
    },

    {
      label: "Applications",
      value: stats.applied,
      icon: FileText,
      color: "bg-cyan-500/15 text-cyan-400",
      href: "/candidate/applications",
    },

    {
      label: "Shortlisted or Beyond",
      value: stats.shortlisted,
      icon: CheckCircle2,
      color: "bg-emerald-500/15 text-emerald-400",
      href: "/candidate/applications",
    },
  ];

  return (
    <div className="space-y-7">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-3 text-sm text-violet-400">
            Career Workspace
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            {pageContent[mode].title}
          </h1>

          <p className="mt-3 text-sm text-slate-400">
            {pageContent[mode].description}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh((value) => value + 1)}
          className="glass flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            prefetch={false}
            className="glass rounded-2xl p-5 transition hover:border-violet-500/40"
          >
            <div className="flex items-start justify-between">
              <div className={`rounded-xl p-3 ${card.color}`}>
                <card.icon size={23} />
              </div>

              <ArrowUpRight
                size={16}
                className="text-slate-500"
              />
            </div>

            <p className="mt-4 text-sm text-slate-400">
              {card.label}
            </p>

            <p className="mt-2 text-3xl font-bold">
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      {/* SEARCH AND FILTERS */}

      <section className="glass rounded-2xl p-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              maxLength={100}
              aria-label="Search jobs"
              placeholder="Job, company, location..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="auth-input pl-10"
            />
          </div>

          <select
            value={type}
            aria-label="Job type"
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Job Types</option>
            <option value="FULL_TIME">Full Time</option>
            <option value="PART_TIME">Part Time</option>
            <option value="CONTRACT">Contract</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="FREELANCE">Freelance</option>
          </select>

          <select
            value={workMode}
            aria-label="Work mode"
            onChange={(event) => {
              setWorkMode(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Work Modes</option>
            <option value="ONSITE">Onsite</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setType("ALL");
              setWorkMode("ALL");
              setPage(1);
            }}
            className="glass rounded-xl px-4 py-3 text-sm text-slate-400"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* JOB RESULTS */}

      {loading ? (
        <div className="flex min-h-72 items-center justify-center">
          <LoaderCircle
            size={35}
            className="animate-spin text-violet-400"
          />
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-red-500/10 p-6 text-center text-red-400">
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="glass flex min-h-80 flex-col items-center justify-center rounded-2xl p-8 text-center">
          <BriefcaseBusiness
            size={48}
            className="mb-5 text-slate-600"
          />

          <h2 className="text-xl font-bold">
            No jobs found
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            {mode === "saved"
              ? "Your saved opportunities will appear here."
              : mode === "applications"
              ? "Your submitted applications will appear here."
              : "Try changing your search or filters."}
          </p>

          {mode !== "browse" && (
            <Link
              href="/candidate/jobs"
              className="primary-button mt-6"
            >
              Explore Jobs
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">

          {jobs.map((job) => (
            <article
              key={job.id}
              className="glass flex flex-col rounded-2xl p-6 transition hover:border-violet-500/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/15 text-xl font-bold text-violet-300">
                  {job.company.charAt(0).toUpperCase()}
                </div>

                <button
                  type="button"
                  disabled={
                    busy || (!job.isAvailable && !job.isSaved)
                  }
                  aria-label={
                    job.isSaved ? "Remove saved job" : "Save job"
                  }
                  aria-pressed={job.isSaved}
                  onClick={() =>
                    performAction(
                      job,
                      job.isSaved ? "unsave" : "save"
                    )
                  }
                  className={`rounded-xl border border-white/10 p-3 disabled:opacity-40 ${
                    job.isSaved
                      ? "text-violet-400"
                      : "text-slate-400"
                  }`}
                >
                  {job.isSaved ? (
                    <BookmarkCheck size={20} />
                  ) : (
                    <Bookmark size={20} />
                  )}
                </button>
              </div>

              <h2 className="mt-5 break-words text-xl font-bold">
                {job.title}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {job.company}
              </p>

              <div className="mt-5 space-y-3 text-sm text-slate-400">
                <p className="flex items-center gap-2">
                  <MapPin size={16} />
                  {job.location}
                </p>

                <p className="flex items-center gap-2">
                  <IndianRupee size={16} />
                  {salary(job)}
                </p>

                <p className="flex items-center gap-2">
                  <Clock3 size={16} />

                  {job.experienceMin}
                  {job.experienceMax !== null
                    ? ` – ${job.experienceMax}`
                    : "+"} years experience
                </p>

                <p className="flex items-center gap-2">
                  <Users size={16} />
                  {job.openings} openings
                </p>
              </div>

              <div className="my-5 flex flex-wrap gap-2">
                <span className="rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-400">
                  {label(job.type)}
                </span>

                <span className="rounded-lg bg-violet-500/10 px-3 py-1.5 text-xs text-violet-400">
                  {job.workMode}
                </span>
              </div>

              <p className="line-clamp-3 break-words text-sm leading-6 text-slate-400">
                {job.description}
              </p>

              <div className="my-5 flex flex-wrap gap-2">
                {job.skills.slice(0, 6).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {job.application && (
                <div className="mb-5 space-y-2">
                  <ApplicationBadge
                    status={job.application.status}
                  />

                  <p className="text-xs text-slate-500">
                    Applied on{" "}
                    {new Date(
                      job.application.createdAt
                    ).toLocaleDateString("en-IN")}
                  </p>

                  {job.application.matchScore !== null && (
                    <p className="text-sm text-violet-400">
                      Skill match: {job.application.matchScore}%
                    </p>
                  )}
                </div>
              )}

              {!job.isAvailable && (
                <p className="mb-4 text-sm text-amber-400">
                  Not accepting applications
                </p>
              )}

              <div className="mt-auto border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => openDetails(job)}
                  className="primary-button w-full justify-center"
                >
                  {job.application
                    ? "View Application"
                    : "View Job Details"}

                  <ArrowUpRight size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* PAGINATION */}

      {!loading && !error && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            {total} matching jobs
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
              className="glass rounded-lg p-3 disabled:opacity-30"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm text-slate-400">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => value + 1)}
              className="glass rounded-lg p-3 disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* JOB DETAILS MODAL */}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6">

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-details-title"
            className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101322]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
              <div>
                <h2
                  id="job-details-title"
                  className="text-2xl font-bold"
                >
                  {selected.title}
                </h2>

                <p className="mt-2 text-slate-400">
                  {selected.company} · {selected.location}
                </p>
              </div>

              <button
                type="button"
                autoFocus
                disabled={busy}
                aria-label="Close job details"
                onClick={closeDetails}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
              >
                <X size={24} />
              </button>
            </header>

            <div className="space-y-7 overflow-y-auto p-6">

              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    name: "Annual Salary",
                    value: salary(selected),
                  },
                  {
                    name: "Job Type",
                    value: label(selected.type),
                  },
                  {
                    name: "Work Mode",
                    value: selected.workMode,
                  },
                  {
                    name: "Vacancies",
                    value: selected.openings,
                  },
                  {
                    name: "Experience",
                    value:
                      selected.experienceMax !== null
                        ? `${selected.experienceMin} – ${selected.experienceMax} years`
                        : `${selected.experienceMin}+ years`,
                  },
                  {
                    name: "Deadline",
                    value: selected.deadline
                      ? new Date(
                          selected.deadline
                        ).toLocaleString("en-IN")
                      : "Not specified",
                  },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-white/10 bg-white/5 p-4"
                  >
                    <p className="text-xs text-slate-500">
                      {item.name}
                    </p>

                    <p className="mt-2 text-sm font-semibold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {[
                {
                  title: "Job Description",
                  content: selected.description,
                },
                {
                  title: "Requirements",
                  content: selected.requirements,
                },
                {
                  title: "Responsibilities",
                  content: selected.responsibilities,
                },
              ].map((section) =>
                section.content ? (
                  <div key={section.title}>
                    <h3 className="mb-3 text-lg font-semibold">
                      {section.title}
                    </h3>

                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-400">
                      {section.content}
                    </p>
                  </div>
                ) : null
              )}

              <div>
                <h3 className="mb-3 text-lg font-semibold">
                  Required Skills
                </h3>

                <div className="flex flex-wrap gap-2">
                  {selected.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg bg-violet-500/10 px-3 py-2 text-sm text-violet-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {selected.application ? (
                <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-5">
                  <h3 className="mb-3 font-semibold">
                    Application Status
                  </h3>

                  <ApplicationBadge
                    status={selected.application.status}
                  />

                  <p className="mt-3 text-sm text-slate-400">
                    Submitted on{" "}
                    {new Date(
                      selected.application.createdAt
                    ).toLocaleString("en-IN")}
                  </p>
                </div>
              ) : selected.isAvailable ? (
                <label className="block">
                  <span className="mb-3 block font-semibold">
                    Cover Letter (Optional)
                  </span>

                  <textarea
                    rows={5}
                    maxLength={5000}
                    disabled={busy}
                    value={coverLetter}
                    onChange={(event) =>
                      setCoverLetter(event.target.value)
                    }
                    placeholder="Tell the recruiter why you are a good fit for this role..."
                    className="auth-input resize-y"
                  />

                  <span className="mt-2 block text-right text-xs text-slate-500">
                    {coverLetter.length}/5000
                  </span>
                </label>
              ) : (
                <p className="rounded-xl bg-amber-500/10 p-4 text-sm text-amber-400">
                  This job is no longer accepting applications.
                </p>
              )}
            </div>

            <footer className="flex flex-wrap justify-end gap-3 border-t border-white/10 p-5">
              <button
                type="button"
                disabled={busy}
                onClick={closeDetails}
                className="glass rounded-xl px-5 py-3 text-sm"
              >
                Close
              </button>

              <button
                type="button"
                disabled={
                  busy ||
                  (!selected.isAvailable && !selected.isSaved)
                }
                onClick={() =>
                  performAction(
                    selected,
                    selected.isSaved ? "unsave" : "save"
                  )
                }
                className="glass flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-40"
              >
                <Bookmark size={17} />

                {selected.isSaved ? "Unsave Job" : "Save Job"}
              </button>

              {!selected.application && selected.isAvailable && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    performAction(selected, "apply")
                  }
                  className="primary-button"
                >
                  {busy ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Send size={18} />
                  )}

                  Apply Now
                </button>
              )}
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}