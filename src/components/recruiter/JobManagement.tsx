"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import toast from "react-hot-toast";

import {
  BriefcaseBusiness,
  Plus,
  Search,
  MapPin,
  Users,
  Pencil,
  X,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  CheckCircle2,
  Archive,
  Clock3,
  IndianRupee,
  RefreshCw,
} from "lucide-react";

type JobStatus = "DRAFT" | "OPEN" | "PAUSED" | "CLOSED";

type JobType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP"
  | "FREELANCE";

type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";

interface Job {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements: string;
  responsibilities: string | null;
  location: string;
  type: JobType;
  workMode: WorkMode;
  status: JobStatus;
  skills: string[];
  experienceMin: number;
  experienceMax: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  openings: number;
  deadline: string | null;
  createdAt: string;
  _count: {
    applications: number;
  };
}

interface JobForm {
  title: string;
  description: string;
  requirements: string;
  responsibilities: string;
  location: string;
  type: JobType;
  workMode: WorkMode;
  status: JobStatus;
  skills: string;
  experienceMin: string;
  experienceMax: string;
  salaryMin: string;
  salaryMax: string;
  openings: string;
  deadline: string;
}

const emptyForm: JobForm = {
  title: "",
  description: "",
  requirements: "",
  responsibilities: "",
  location: "",
  type: "FULL_TIME",
  workMode: "ONSITE",
  status: "DRAFT",
  skills: "",
  experienceMin: "0",
  experienceMax: "",
  salaryMin: "",
  salaryMax: "",
  openings: "1",
  deadline: "",
};

const statusColors = {
  DRAFT: "bg-slate-500/15 text-slate-400",
  OPEN: "bg-emerald-500/15 text-emerald-400",
  PAUSED: "bg-amber-500/15 text-amber-400",
  CLOSED: "bg-red-500/15 text-red-400",
};

const jobTypes: JobType[] = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "FREELANCE",
];

const workModes: WorkMode[] = [
  "ONSITE",
  "REMOTE",
  "HYBRID",
];

const statuses: JobStatus[] = [
  "DRAFT",
  "OPEN",
  "PAUSED",
  "CLOSED",
];

function formatLabel(value: string) {
  return value.replaceAll("_", " ");
}

function localDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16);
}

function formatSalary(job: Job) {
  const format = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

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

export default function JobManagement() {
  const [jobs, setJobs] = useState<Job[]>([]);

  const [stats, setStats] = useState({
    totalJobs: 0,
    openJobs: 0,
    draftJobs: 0,
    closedJobs: 0,
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [workMode, setWorkMode] = useState("ALL");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] = useState<JobForm>({
    ...emptyForm,
  });

  const [saving, setSaving] = useState(false);

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search,
          status,
          type,
          workMode,
          page: String(page),
        });

        const response = await fetch(
          `/api/recruiter/jobs?${params}`,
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

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load jobs"
        );

        setJobs([]);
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
  }, [search, status, type, workMode, page, refreshKey]);

  function updateForm<K extends keyof JobForm>(
    key: K,
    value: JobForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setModalOpen(true);
  }

  function openEdit(job: Job) {
    setEditingId(job.id);

    setForm({
      title: job.title,
      description: job.description,
      requirements: job.requirements,
      responsibilities: job.responsibilities || "",
      location: job.location,
      type: job.type,
      workMode: job.workMode,
      status: job.status,
      skills: job.skills.join(", "),
      experienceMin: String(job.experienceMin),
      experienceMax: job.experienceMax === null
        ? ""
        : String(job.experienceMax),
      salaryMin: job.salaryMin === null
        ? ""
        : String(job.salaryMin),
      salaryMax: job.salaryMax === null
        ? ""
        : String(job.salaryMax),
      openings: String(job.openings),
      deadline: localDateTime(job.deadline),
    });

    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      const payload = {
        ...form,

        skills: form.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),

        experienceMin: Number(form.experienceMin),

        experienceMax: form.experienceMax === ""
          ? null
          : Number(form.experienceMax),

        salaryMin: form.salaryMin === ""
          ? null
          : Number(form.salaryMin),

        salaryMax: form.salaryMax === ""
          ? null
          : Number(form.salaryMax),

        openings: Number(form.openings),

        deadline: form.deadline
          ? new Date(form.deadline).toISOString()
          : null,
      };

      const response = await fetch("/api/recruiter/jobs", {
        method: editingId ? "PUT" : "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(
          editingId
            ? { id: editingId, job: payload }
            : payload
        ),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save job");
      }

      toast.success(data.message);

      setModalOpen(false);
      setEditingId(null);
      setPage(1);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save job"
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(
    job: Job,
    nextStatus: JobStatus
  ) {
    if (updatingId || job.status === nextStatus) return;

    if (
      nextStatus === "CLOSED" &&
      !window.confirm(`Close "${job.title}"?`)
    ) {
      return;
    }

    setUpdatingId(job.id);

    try {
      const response = await fetch("/api/recruiter/jobs", {
        method: "PATCH",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          id: job.id,
          status: nextStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update status");
      }

      toast.success(data.message);

      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const cards = [
    {
      label: "Total Jobs",
      value: stats.totalJobs,
      icon: BriefcaseBusiness,
      color: "text-violet-400 bg-violet-500/15",
    },
    {
      label: "Open Jobs",
      value: stats.openJobs,
      icon: CheckCircle2,
      color: "text-emerald-400 bg-emerald-500/15",
    },
    {
      label: "Draft Jobs",
      value: stats.draftJobs,
      icon: FileText,
      color: "text-amber-400 bg-amber-500/15",
    },
    {
      label: "Closed Jobs",
      value: stats.closedJobs,
      icon: Archive,
      color: "text-red-400 bg-red-500/15",
    },
  ];

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-3 text-sm text-violet-400">
            Recruitment Workspace
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            Manage Jobs
          </h1>

          <p className="mt-3 text-sm text-slate-400">
            Create and manage your company&apos;s job openings.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="primary-button"
        >
          <Plus size={20} />
          Create Job
        </button>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="glass rounded-2xl p-5 sm:p-6"
          >
            <div className={`inline-flex rounded-xl p-3 ${card.color}`}>
              <card.icon size={23} />
            </div>

            <p className="mt-4 text-sm text-slate-400">
              {card.label}
            </p>

            <p className="mt-2 text-3xl font-bold">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* SEARCH AND FILTERS */}

      <section className="glass rounded-2xl p-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              aria-label="Search jobs"
              placeholder="Search jobs..."
              maxLength={100}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="auth-input pl-10"
            />
          </div>

          <select
            value={status}
            aria-label="Filter job status"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Statuses</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>

          <select
            value={type}
            aria-label="Filter job type"
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Job Types</option>

            {jobTypes.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>

          <select
            value={workMode}
            aria-label="Filter work mode"
            onChange={(event) => {
              setWorkMode(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Work Modes</option>

            {workModes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatus("ALL");
              setType("ALL");
              setWorkMode("ALL");
              setPage(1);
              setRefreshKey((value) => value + 1);
            }}
            className="glass flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-slate-400"
          >
            <RefreshCw size={17} />
            Reset
          </button>
        </div>
      </section>

      {/* JOB CARDS */}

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
            size={50}
            className="mb-5 text-slate-600"
          />

          <h2 className="text-xl font-bold">
            No jobs found
          </h2>

          <p className="mb-6 mt-3 text-sm text-slate-500">
            Create a job or change your search filters.
          </p>

          <button
            type="button"
            onClick={openCreate}
            className="primary-button"
          >
            <Plus size={18} />
            Create Job
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="glass flex flex-col rounded-2xl p-6 transition hover:border-violet-500/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
                  <BriefcaseBusiness size={25} />
                </div>

                <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusColors[job.status]}`}>
                  {job.status}
                </span>
              </div>

              <h2 className="mt-5 break-words text-xl font-bold">
                {job.title}
              </h2>

              <p className="mt-2 break-words text-sm text-slate-400">
                {job.company}
              </p>

              <div className="mt-5 space-y-3 text-sm text-slate-400">
                <p className="flex items-center gap-2">
                  <MapPin size={16} />
                  {job.location}
                </p>

                <p className="flex items-center gap-2">
                  <IndianRupee size={16} />
                  {formatSalary(job)}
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
                  {job.openings} openings · {job._count.applications} applicants
                </p>
              </div>

              <div className="my-5 flex flex-wrap gap-2">
                <span className="rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-400">
                  {formatLabel(job.type)}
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
                    className="max-w-full break-words rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300"
                  >
                    {skill}
                  </span>
                ))}

                {job.skills.length > 6 && (
                  <span className="px-2 py-1.5 text-xs text-slate-500">
                    +{job.skills.length - 6} more
                  </span>
                )}
              </div>

              {job.deadline && (
                <p className="mb-5 text-xs text-slate-500">
                  Deadline: {new Date(job.deadline).toLocaleString("en-IN")}
                </p>
              )}

              <div className="mt-auto flex gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => openEdit(job)}
                  className="glass flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm"
                >
                  <Pencil size={16} />
                  Edit
                </button>

                <select
                  aria-label={`Change status of ${job.title}`}
                  value={job.status}
                  disabled={updatingId !== null}
                  onChange={(event) =>
                    changeStatus(
                      job,
                      event.target.value as JobStatus
                    )
                  }
                  className="auth-input min-w-0 flex-1 text-sm"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="OPEN">Publish</option>
                  <option value="PAUSED">Pause</option>
                  <option value="CLOSED">Close</option>
                </select>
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

      {/* CREATE / EDIT JOB MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6">

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-modal-title"
            className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101322] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-white/10 p-5 sm:p-6">
              <div>
                <h2
                  id="job-modal-title"
                  className="text-2xl font-bold"
                >
                  {editingId ? "Edit Job" : "Create New Job"}
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Enter job details and hiring requirements.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close job form"
                disabled={saving}
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
              >
                <X size={24} />
              </button>
            </header>

            <form
              onSubmit={handleSubmit}
              className="overflow-y-auto p-5 sm:p-6"
            >
              <div className="grid gap-5 md:grid-cols-2">

                <label className="block">
                  <span className="mb-2 block text-sm">
                    Job Title *
                  </span>

                  <input
                    autoFocus
                    required
                    minLength={3}
                    maxLength={120}
                    value={form.title}
                    onChange={(event) =>
                      updateForm("title", event.target.value)
                    }
                    placeholder="Full Stack Developer"
                    className="auth-input"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm">
                    Location *
                  </span>

                  <input
                    required
                    maxLength={150}
                    value={form.location}
                    onChange={(event) =>
                      updateForm("location", event.target.value)
                    }
                    placeholder="Mumbai, India"
                    className="auth-input"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm">
                    Job Type
                  </span>

                  <select
                    value={form.type}
                    onChange={(event) =>
                      updateForm("type", event.target.value as JobType)
                    }
                    className="auth-input"
                  >
                    {jobTypes.map((item) => (
                      <option key={item} value={item}>
                        {formatLabel(item)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm">
                    Work Mode
                  </span>

                  <select
                    value={form.workMode}
                    onChange={(event) =>
                      updateForm("workMode", event.target.value as WorkMode)
                    }
                    className="auth-input"
                  >
                    {workModes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                {([
                  {
                    key: "experienceMin",
                    label: "Minimum Experience (Years)",
                    min: 0,
                    max: 50,
                    required: true,
                  },
                  {
                    key: "experienceMax",
                    label: "Maximum Experience (Years)",
                    min: 0,
                    max: 50,
                    required: false,
                  },
                  {
                    key: "salaryMin",
                    label: "Minimum Annual Salary (INR)",
                    min: 0,
                    max: 1000000000,
                    required: false,
                  },
                  {
                    key: "salaryMax",
                    label: "Maximum Annual Salary (INR)",
                    min: 0,
                    max: 1000000000,
                    required: false,
                  },
                  {
                    key: "openings",
                    label: "Number of Openings",
                    min: 1,
                    max: 10000,
                    required: true,
                  },
                ] as const).map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-2 block text-sm">
                      {field.label}
                    </span>

                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      step={1}
                      required={field.required}
                      value={form[field.key]}
                      onChange={(event) =>
                        updateForm(field.key, event.target.value)
                      }
                      className="auth-input"
                    />
                  </label>
                ))}

                <label className="block">
                  <span className="mb-2 block text-sm">
                    Application Deadline
                  </span>

                  <input
                    type="datetime-local"
                    value={form.deadline}
                    onChange={(event) =>
                      updateForm("deadline", event.target.value)
                    }
                    className="auth-input [color-scheme:dark]"
                  />
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm">
                    Required Skills *
                  </span>

                  <input
                    required
                    maxLength={1800}
                    value={form.skills}
                    onChange={(event) =>
                      updateForm("skills", event.target.value)
                    }
                    placeholder="React, Node.js, TypeScript, PostgreSQL"
                    className="auth-input"
                  />

                  <span className="mt-2 block text-xs text-slate-500">
                    Separate each skill with a comma.
                  </span>
                </label>

                {([
                  {
                    key: "description",
                    label: "Job Description",
                    required: true,
                    min: 20,
                  },
                  {
                    key: "requirements",
                    label: "Job Requirements",
                    required: true,
                    min: 10,
                  },
                  {
                    key: "responsibilities",
                    label: "Responsibilities",
                    required: false,
                    min: 0,
                  },
                ] as const).map((field) => (
                  <label
                    key={field.key}
                    className="block md:col-span-2"
                  >
                    <span className="mb-2 block text-sm">
                      {field.label}
                      {field.required ? " *" : ""}
                    </span>

                    <textarea
                      rows={4}
                      required={field.required}
                      minLength={field.min}
                      maxLength={10000}
                      value={form[field.key]}
                      onChange={(event) =>
                        updateForm(field.key, event.target.value)
                      }
                      className="auth-input resize-y"
                    />
                  </label>
                ))}

                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm">
                    Job Status
                  </span>

                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm("status", event.target.value as JobStatus)
                    }
                    className="auth-input"
                  >
                    <option value="DRAFT">Save as Draft</option>
                    <option value="OPEN">Publish Job</option>
                    <option value="PAUSED">Paused</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </label>
              </div>

              <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="glass rounded-xl px-6 py-3 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="primary-button"
                >
                  {saving ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Saving...
                    </>
                  ) : editingId ? (
                    "Save Changes"
                  ) : (
                    "Create Job"
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}