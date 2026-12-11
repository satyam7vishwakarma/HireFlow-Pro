"use client";

import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  Users, Workflow, CalendarDays, Bell,
  ChartNoAxesCombined, LoaderCircle, Download,
  RefreshCw, X, ChevronLeft, ChevronRight,
} from "lucide-react";

export type WorkspaceMode =
  | "applicants"
  | "pipeline"
  | "interviews"
  | "analytics"
  | "notifications";

type Role = "ADMIN" | "RECRUITER" | "CANDIDATE";

const stages = [
  "APPLIED", "SCREENING", "SHORTLISTED", "INTERVIEW",
  "OFFERED", "HIRED", "REJECTED", "WITHDRAWN",
];

const transitions: Record<string, string[]> = {
  APPLIED: ["SCREENING", "REJECTED"],
  SCREENING: ["SHORTLISTED", "REJECTED"],
  SHORTLISTED: ["INTERVIEW", "REJECTED"],
  INTERVIEW: ["OFFERED", "REJECTED"],
  OFFERED: ["HIRED", "REJECTED"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

const colors: Record<string, string> = {
  APPLIED: "bg-blue-500/10 text-blue-400",
  SCREENING: "bg-cyan-500/10 text-cyan-400",
  SHORTLISTED: "bg-violet-500/10 text-violet-400",
  INTERVIEW: "bg-amber-500/10 text-amber-400",
  OFFERED: "bg-teal-500/10 text-teal-400",
  HIRED: "bg-emerald-500/10 text-emerald-400",
  REJECTED: "bg-red-500/10 text-red-400",
  WITHDRAWN: "bg-slate-500/10 text-slate-400",
  SCHEDULED: "bg-violet-500/10 text-violet-400",
  COMPLETED: "bg-emerald-500/10 text-emerald-400",
  CANCELLED: "bg-red-500/10 text-red-400",
};

const config = {
  applicants: {
    title: "Applicant Management",
    description: "Review candidates and their applications.",
    icon: Users,
  },
  pipeline: {
    title: "Recruitment Pipeline",
    description: "Manage every stage of your hiring process.",
    icon: Workflow,
  },
  interviews: {
    title: "Interviews",
    description: "Manage your recruitment interviews.",
    icon: CalendarDays,
  },
  analytics: {
    title: "Recruitment Analytics",
    description: "Track real recruitment performance.",
    icon: ChartNoAxesCombined,
  },
  notifications: {
    title: "Notifications",
    description: "Stay updated with recruitment activity.",
    icon: Bell,
  },
};

interface Applicant {
  id: string;
  status: string;
  createdAt: string;
  coverLetter: string | null;
  hasResume: boolean;
  matchScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  job: {
    title: string;
    company: string;
    skills: string[];
  };
  candidate: {
    name: string;
    email: string;
    candidateProfile: {
      headline: string | null;
      skills: string[];
      experience: number;
      education: string | null;
    } | null;
  };
}

interface Interview {
  id: string;
  title: string;
  type: string;
  status: string;
  scheduledAt: string;
  duration: number;
  meetingLink: string | null;
  location: string | null;
  application: {
    job: { title: string; company: string };
    candidate: { name: string };
  };
}

interface Notice {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface AnalyticsItem {
  status: string;
  count: number;
}

interface WorkspaceData {
  applications?: Applicant[];
  interviews?: Interview[];
  notifications?: Notice[];
  unread?: number;
  total?: number;
  totalPages?: number;
  analytics?: {
    jobs: AnalyticsItem[];
    applications: AnalyticsItem[];
    interviews: AnalyticsItem[];
  };
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
      colors[status] || "bg-white/5 text-slate-300"
    }`}>
      {label(status)}
    </span>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="glass rounded-2xl p-10 text-center text-slate-400">
      {message}
    </div>
  );
}

export default function HiringWorkspace({
  mode, role,
}: {
  mode: WorkspaceMode;
  role: Role;
}) {
  const [data, setData] = useState<WorkspaceData>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Applicant | null>(null);
  const [scheduling, setScheduling] = useState<Applicant | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const Icon = config[mode].icon;
  const applicants = data.applications || [];

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          mode, search, status, page: String(page),
        });

        const response = await fetch(`/api/workspace?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load workspace");
        }

        if (controller.signal.aborted) return;

        setData(result);

        if (result.totalPages && page > result.totalPages) {
          setPage(result.totalPages);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error
            ? error.message : "Unable to load workspace");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, search, status, page, refresh]);

  async function performAction(payload: Record<string, unknown>) {
    if (busy) return false;

    setBusy(true);

    try {
      const response = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed");
      }

      toast.success(result.message);
      setSelected(null);
      setRefresh((value) => value + 1);
      return true;
    } catch (error) {
      toast.error(error instanceof Error
        ? error.message : "Request failed");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function changeStatus(applicant: Applicant, nextStatus: string) {
    if (!transitions[applicant.status]?.includes(nextStatus)) {
      toast.error("Invalid recruitment stage");
      return;
    }

    if (
      ["HIRED", "REJECTED"].includes(nextStatus) &&
      !window.confirm(
        `Mark ${applicant.candidate.name} as ${nextStatus.toLowerCase()}?`
      )
    ) return;

    void performAction({
      action: "status",
      applicationId: applicant.id,
      status: nextStatus,
    });
  }

  async function scheduleInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!scheduling || busy) return;

    const form = new FormData(event.currentTarget);
    const date = new Date(String(form.get("scheduledAt")));

    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      toast.error("Select a future date and time");
      return;
    }

    const success = await performAction({
      action: "interview",
      applicationId: scheduling.id,
      title: String(form.get("title")),
      type: String(form.get("type")),
      scheduledAt: date.toISOString(),
      duration: Number(form.get("duration")),
      meetingLink: String(form.get("meetingLink") || ""),
      location: String(form.get("location") || ""),
    });

    if (success) setScheduling(null);
  }

  function applicantCard(applicant: Applicant, draggable = false) {
    return (
      <article
        key={applicant.id}
        draggable={draggable && !busy}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", applicant.id);
          event.dataTransfer.effectAllowed = "move";
          setDragging(applicant.id);
        }}
        onDragEnd={() => setDragging(null)}
        className={`glass space-y-4 rounded-2xl p-5 ${
          draggable ? "cursor-grab" : ""
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words font-bold">
              {applicant.candidate.name}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {applicant.job.title}
            </p>
          </div>
          <StatusBadge status={applicant.status} />
        </div>

        <div className="rounded-xl bg-violet-500/10 p-4">
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-slate-400">Profile Skill Match</span>
            <strong className="text-violet-400">
              {applicant.matchScore === null
                ? "N/A" : `${applicant.matchScore}%`}
            </strong>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400"
              style={{ width: `${applicant.matchScore || 0}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {applicant.matchedSkills.length} matched keywords
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelected(applicant)}
          className="glass w-full rounded-xl px-4 py-3 text-sm"
        >
          View Candidate
        </button>

        {!!transitions[applicant.status]?.length && (
          <select
            value=""
            disabled={busy}
            aria-label="Change recruitment stage"
            onChange={(event) =>
              changeStatus(applicant, event.target.value)}
            className="auth-input w-full"
          >
            <option value="" disabled>Move to stage</option>
            {transitions[applicant.status].map((stage) => (
              <option key={stage} value={stage}>{label(stage)}</option>
            ))}
          </select>
        )}

        {["SHORTLISTED", "INTERVIEW"].includes(applicant.status) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setScheduling(applicant)}
            className="primary-button w-full justify-center text-sm"
          >
            <CalendarDays size={16} />
            Schedule Interview
          </button>
        )}
      </article>
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm text-violet-400">
            <Icon size={18} /> HireFlow Workspace
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {config[mode].title}
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            {config[mode].description}
          </p>
        </div>
        <button
          type="button"
          disabled={loading || busy}
          onClick={() => setRefresh((value) => value + 1)}
          className="glass flex items-center gap-2 rounded-xl px-5 py-3"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {["applicants", "pipeline"].includes(mode) && (
        <div className="glass grid gap-4 rounded-2xl p-5 md:grid-cols-2">
          <input
            value={search}
            maxLength={100}
            placeholder="Search candidate or job..."
            aria-label="Search applicants"
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="auth-input w-full"
          />
          <select
            value={status}
            aria-label="Filter recruitment stage"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="auth-input w-full"
          >
            <option value="ALL">All Stages</option>
            {stages.map((stage) => (
              <option key={stage} value={stage}>{label(stage)}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-72 items-center justify-center">
          <LoaderCircle size={35} className="animate-spin text-violet-400" />
        </div>
      ) : error ? (
        <div className="glass rounded-2xl p-6 text-red-400">{error}</div>
      ) : (
        <>
          {mode === "applicants" && (
            <>
              <p className="text-sm text-slate-400">
                {data.total || 0} matching applications
              </p>
              {!applicants.length ? (
                <Empty message="No applications found." />
              ) : (
                <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                  {applicants.map((item) => applicantCard(item))}
                </div>
              )}
            </>
          )}

          {mode === "pipeline" && (
            <>
              <p className="text-sm text-slate-400">
                Drag candidates to a valid next stage.
                On mobile, use the stage dropdown.
                Counts show the current page.
              </p>
              <div className="overflow-x-auto pb-5">
                <div className="flex min-w-max gap-4">
                  {stages.map((stage) => {
                    const items = applicants.filter(
                      (item) => item.status === stage
                    );

                    return (
                      <section
                        key={stage}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault();

                          const id = event.dataTransfer.getData("text/plain");
                          const applicant = applicants.find(
                            (item) => item.id === id
                          );

                          setDragging(null);

                          if (applicant && !busy) {
                            changeStatus(applicant, stage);
                          }
                        }}
                        className={`min-h-[500px] w-80 space-y-4 rounded-2xl border bg-[#0d1120] p-4 ${
                          dragging ? "border-violet-500/30" : "border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <StatusBadge status={stage} />
                          <span className="text-sm text-slate-400">
                            {items.length}
                          </span>
                        </div>
                        {items.map((item) => applicantCard(item, true))}
                      </section>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {mode === "interviews" && (
            <>
              {!(data.interviews || []).length && (
                <Empty message="No interviews scheduled." />
              )}
              <div className="grid gap-5 md:grid-cols-2">
                {(data.interviews || []).map((item) => (
                  <article key={item.id} className="glass space-y-4 rounded-2xl p-6">
                    <div className="flex justify-between">
                      <CalendarDays className="text-violet-400" />
                      <StatusBadge status={item.status} />
                    </div>
                    <h2 className="text-xl font-bold">{item.title}</h2>
                    <p className="text-sm text-slate-400">
                      {item.application.job.title} - {item.application.job.company}
                    </p>
                    {role === "RECRUITER" && (
                      <p>Candidate: {item.application.candidate.name}</p>
                    )}
                    <p className="text-violet-300">
                      {new Date(item.scheduledAt).toLocaleString("en-IN")}
                    </p>
                    <p className="text-sm text-slate-400">
                      {label(item.type)} - {item.duration} minutes
                    </p>
                    {item.location && (
                      <p className="break-words text-sm">{item.location}</p>
                    )}
                    {item.meetingLink?.startsWith("https://") &&
                      item.status === "SCHEDULED" && (
                        <a
                          href={item.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="primary-button"
                        >
                          Open Meeting
                        </a>
                    )}
                    {role === "RECRUITER" && item.status === "SCHEDULED" && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => performAction({
                            action: "interviewStatus",
                            interviewId: item.id,
                            status: "COMPLETED",
                          })}
                          className="rounded-xl bg-emerald-500/10 px-4 py-3 text-emerald-400"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm("Cancel this interview?")) {
                              void performAction({
                                action: "interviewStatus",
                                interviewId: item.id,
                                status: "CANCELLED",
                              });
                            }
                          }}
                          className="rounded-xl bg-red-500/10 px-4 py-3 text-red-400"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}

          {mode === "notifications" && (
            <section className="glass space-y-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-bold">{data.unread || 0} unread notifications</h2>
                <button
                  type="button"
                  disabled={busy || !data.unread}
                  onClick={() => performAction({ action: "readAll" })}
                  className="primary-button disabled:opacity-40"
                >
                  Mark All Read
                </button>
              </div>
              {!(data.notifications || []).length && (
                <p className="py-10 text-center text-slate-500">
                  No notifications yet.
                </p>
              )}
              {(data.notifications || []).map((item) => (
                <article
                  key={item.id}
                  className={`rounded-xl border p-5 ${
                    item.isRead
                      ? "border-white/10 bg-white/5"
                      : "border-violet-500/30 bg-violet-500/10"
                  }`}
                >
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="mt-2 break-words text-sm text-slate-400">
                    {item.message}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString("en-IN")}
                  </p>
                </article>
              ))}
            </section>
          )}

          {mode === "analytics" && data.analytics && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                {Object.entries(data.analytics).map(([name, items]) => (
                  <div key={name} className="glass rounded-2xl p-6">
                    <p className="capitalize text-slate-400">Total {name}</p>
                    <p className="mt-3 text-4xl font-bold text-violet-400">
                      {items.reduce((sum, item) => sum + item.count, 0)}
                    </p>
                  </div>
                ))}
              </div>

              {Object.entries(data.analytics).map(([name, items]) => {
                const total = items.reduce((sum, item) => sum + item.count, 0);

                return (
                  <section key={name} className="glass space-y-5 rounded-2xl p-6">
                    <h2 className="text-xl font-bold capitalize">
                      {name} Breakdown
                    </h2>
                    {!items.length && (
                      <p className="text-slate-500">No data available.</p>
                    )}
                    {items.map((item) => (
                      <div key={item.status} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{label(item.status)}</span>
                          <span>{item.count}</span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400"
                            style={{
                              width: `${total ? item.count / total * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
          )}

          {mode !== "analytics" && (
            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                className="glass rounded-xl p-3 disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-slate-400">
                Page {page} of {data.totalPages || 1}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= (data.totalPages || 1)}
                onClick={() => setPage((value) => value + 1)}
                className="glass rounded-xl p-3 disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Candidate details"
            className="max-h-[92dvh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl border border-white/10 bg-[#101322] p-6"
          >
            <div className="flex justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{selected.candidate.name}</h2>
                <p className="mt-2 break-all text-sm text-slate-400">
                  {selected.candidate.email}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close candidate details"
                onClick={() => setSelected(null)}
              >
                <X />
              </button>
            </div>

            <p>
              {selected.candidate.candidateProfile?.headline ||
                "Professional headline not provided"}
            </p>

            <p className="text-sm text-slate-400">
              Education: {selected.candidate.candidateProfile?.education ||
                "Not provided"}
            </p>

            <p className="text-sm text-slate-400">
              Experience: {selected.candidate.candidateProfile
                ? `${selected.candidate.candidateProfile.experience} years`
                : "Not provided"}
            </p>

            <div className="rounded-xl bg-violet-500/10 p-5">
              <p className="text-sm text-slate-400">Current Profile Skill Match</p>
              <p className="mt-2 text-4xl font-bold text-violet-400">
                {selected.matchScore === null ? "N/A" : `${selected.matchScore}%`}
              </p>
              <p className="mt-3 text-xs text-slate-400">
                Keyword comparison only. Not an assessment of candidate suitability.
              </p>
            </div>

            <div>
              <h3 className="mb-3 font-semibold text-emerald-400">Matched Skills</h3>
              <div className="flex flex-wrap gap-2">
                {selected.matchedSkills.map((skill) => (
                  <span key={skill} className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {skill}
                  </span>
                ))}
                {!selected.matchedSkills.length && (
                  <p className="text-sm text-slate-500">No matching keywords.</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold text-amber-400">Missing Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {selected.missingSkills.map((skill) => (
                  <span key={skill} className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold">Cover Letter</h3>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-400">
                {selected.coverLetter || "Not provided"}
              </p>
            </div>

            {selected.hasResume ? (
              <a
                href={`/api/workspace?mode=resume&applicationId=${encodeURIComponent(selected.id)}`}
                download
                className="primary-button"
              >
                <Download size={18} /> Download Submitted Resume
              </a>
            ) : (
              <p className="text-sm text-slate-500">
                No resume attached to this application.
              </p>
            )}
          </section>
        </div>
      )}

      {scheduling && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={scheduleInterview}
            role="dialog"
            aria-modal="true"
            aria-label="Schedule interview"
            className="max-h-[92dvh] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl border border-white/10 bg-[#101322] p-6"
          >
            <div className="flex justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Schedule Interview</h2>
                <p className="mt-2 text-slate-400">{scheduling.candidate.name}</p>
              </div>
              <button
                type="button"
                disabled={busy}
                aria-label="Close interview form"
                onClick={() => setScheduling(null)}
              >
                <X />
              </button>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm">Interview Title</span>
              <input
                name="title"
                required
                minLength={3}
                maxLength={150}
                defaultValue={`${scheduling.job.title} Interview`}
                className="auth-input w-full"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Interview Type</span>
              <select name="type" defaultValue="VIDEO" className="auth-input w-full">
                <option value="VIDEO">Video</option>
                <option value="PHONE">Phone</option>
                <option value="IN_PERSON">In Person</option>
                <option value="TECHNICAL">Technical</option>
                <option value="HR">HR</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Date & Time (Local Time)</span>
              <input
                name="scheduledAt"
                type="datetime-local"
                required
                className="auth-input w-full [color-scheme:dark]"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Duration (Minutes)</span>
              <input
                name="duration"
                type="number"
                min={15}
                max={180}
                defaultValue={30}
                required
                className="auth-input w-full"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Meeting Link</span>
              <input
                name="meetingLink"
                type="url"
                maxLength={500}
                placeholder="https://meet.google.com/..."
                className="auth-input w-full"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Location or Instructions</span>
              <input
                name="location"
                maxLength={300}
                placeholder="Office address or joining instructions"
                className="auth-input w-full"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="primary-button w-full justify-center"
            >
              {busy ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <CalendarDays size={18} />
              )}
              Schedule Interview
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
