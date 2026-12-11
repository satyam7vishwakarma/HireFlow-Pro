"use client";

import { useEffect, useState } from "react";
import {
  LoaderCircle,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

export type AdminMode =
  "jobs" | "applications" | "analytics" | "settings";

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  workMode: string;
  status: string;
  createdAt: string;
  recruiter: { name: string };
  _count: { applications: number };
}

interface Application {
  id: string;
  status: string;
  createdAt: string;
  candidate: { name: string };
  job: { title: string; company: string };
}

interface Stage {
  name: string;
  count: number;
}

interface PlatformData {
  jobs?: Job[];
  applications?: Application[];
  total?: number;
  totalPages?: number;
  stats?: Record<string, number>;
  applicationStages?: Stage[];
  jobStages?: Stage[];
  account?: {
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  };
  platform?: Record<string, string>;
}

const titles: Record<AdminMode, string> = {
  jobs: "All Jobs",
  applications: "All Applications",
  analytics: "Platform Analytics",
  settings: "Admin Settings",
};

const statLabels: Record<string, string> = {
  users: "Total Users",
  candidates: "Candidates",
  recruiters: "Recruiters",
  inactiveRecruiters: "Inactive Recruiters",
  jobs: "Total Jobs",
  openJobs: "Open Jobs",
  applications: "Applications",
  interviews: "Interviews",
  hired: "Hired Candidates",
};

function Status({ value }: { value: string }) {
  const color =
    ["OPEN", "HIRED", "COMPLETED"].includes(value)
      ? "bg-emerald-500/10 text-emerald-400"
      : ["REJECTED", "CLOSED", "CANCELLED"].includes(value)
        ? "bg-red-500/10 text-red-400"
        : "bg-violet-500/10 text-violet-400";

  return (
    <span className={`inline-block rounded-lg px-3 py-1 text-xs font-semibold ${color}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}

function StageChart({
  title,
  items,
}: {
  title: string;
  items: Stage[];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="glass rounded-2xl p-6">
      <h2 className="mb-6 text-xl font-bold">{title}</h2>

      {!items.length && (
        <p className="text-sm text-slate-400">No data available.</p>
      )}

      <div className="space-y-5">
        {items.map((item) => (
          <div key={item.name}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-slate-300">
                {item.name.replaceAll("_", " ")}
              </span>
              <span>{item.count}</span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400"
                style={{
                  width: `${total ? item.count / total * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AdminPlatform({
  mode,
}: {
  mode: AdminMode;
}) {
  const [data, setData] = useState<PlatformData>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          mode,
          search,
          page: String(page),
        });

        const response = await fetch(`/api/admin/platform?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load data");
        }

        setData(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Request failed");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, search, page, refresh]);

  const tableMode = mode === "jobs" || mode === "applications";

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm text-violet-400">
            Administration Workspace
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {titles[mode]}
          </h1>
          <p className="mt-2 text-slate-400">
            Monitor and manage your recruitment platform.
          </p>
        </div>

        <button
          onClick={() => setRefresh((value) => value + 1)}
          className="primary-button"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {tableMode && (
        <div className="glass flex items-center gap-3 rounded-xl p-4">
          <Search size={20} className="text-slate-400" />

          <input
            value={search}
            maxLength={100}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search records..."
            className="w-full bg-transparent outline-none"
          />
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <LoaderCircle size={36} className="animate-spin text-violet-400" />
        </div>
      ) : error ? (
        <div className="glass rounded-xl p-6 text-red-400">{error}</div>
      ) : (
        <>
          {mode === "analytics" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Object.entries(data.stats || {}).map(([key, value]) => (
                  <div key={key} className="glass rounded-2xl p-6">
                    <p className="text-sm text-slate-400">
                      {statLabels[key] || key}
                    </p>
                    <p className="mt-3 text-4xl font-bold text-violet-300">
                      {value.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <StageChart
                  title="Application Distribution"
                  items={data.applicationStages || []}
                />
                <StageChart
                  title="Job Status Distribution"
                  items={data.jobStages || []}
                />
              </div>
            </>
          )}

          {mode === "jobs" && (
            <section className="glass overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead className="border-b border-white/10 bg-white/5 text-slate-400">
                    <tr>
                      {["Job", "Recruiter", "Location", "Type", "Status", "Applicants"].map((heading) => (
                        <th key={heading} className="p-4 font-medium">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {(data.jobs || []).map((job) => (
                      <tr key={job.id} className="border-b border-white/5 hover:bg-white/5">
                        <td className="p-4">
                          <p className="font-semibold">{job.title}</p>
                          <p className="mt-1 text-xs text-slate-400">{job.company}</p>
                        </td>
                        <td className="p-4">{job.recruiter.name}</td>
                        <td className="p-4">{job.location}</td>
                        <td className="p-4">{job.type.replaceAll("_", " ")}</td>
                        <td className="p-4"><Status value={job.status} /></td>
                        <td className="p-4">{job._count.applications}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!data.jobs?.length && (
                <p className="p-10 text-center text-slate-400">No jobs found.</p>
              )}
            </section>
          )}

          {mode === "applications" && (
            <section className="glass overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead className="border-b border-white/10 bg-white/5 text-slate-400">
                    <tr>
                      {["Candidate", "Job", "Company", "Status", "Applied On"].map((heading) => (
                        <th key={heading} className="p-4 font-medium">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {(data.applications || []).map((item) => (
                      <tr key={item.id} className="border-b border-white/5 hover:bg-white/5">
                        <td className="p-4 font-semibold">{item.candidate.name}</td>
                        <td className="p-4">{item.job.title}</td>
                        <td className="p-4">{item.job.company}</td>
                        <td className="p-4"><Status value={item.status} /></td>
                        <td className="p-4 text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!data.applications?.length && (
                <p className="p-10 text-center text-slate-400">
                  No applications found.
                </p>
              )}
            </section>
          )}

          {mode === "settings" && data.account && (
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="glass rounded-2xl p-6">
                <h2 className="mb-6 flex items-center gap-3 text-xl font-bold">
                  <ShieldCheck className="text-violet-400" />
                  Administrator Account
                </h2>

                {Object.entries({
                  Name: data.account.name,
                  Email: data.account.email,
                  Role: data.account.role,
                  Status: data.account.isActive ? "Active" : "Inactive",
                }).map(([key, value]) => (
                  <div key={key} className="border-b border-white/5 py-4">
                    <p className="text-xs text-slate-400">{key}</p>
                    <p className="mt-2 break-all font-medium">{value}</p>
                  </div>
                ))}
              </section>

              <section className="glass rounded-2xl p-6">
                <h2 className="mb-6 text-xl font-bold">Platform Information</h2>

                {Object.entries(data.platform || {}).map(([key, value]) => (
                  <div key={key} className="border-b border-white/5 py-4">
                    <p className="text-xs capitalize text-slate-400">{key}</p>
                    <p className="mt-2 font-medium">{value}</p>
                  </div>
                ))}

                <p className="mt-5 text-xs text-slate-400">
                  Configuration is managed through server environment variables.
                </p>
              </section>
            </div>
          )}

          {tableMode && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-slate-400">
                {data.total || 0} records - Page {page} of {data.totalPages || 1}
              </p>

              <div className="flex gap-3">
                <button
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                  className="glass rounded-xl p-3 disabled:opacity-30"
                >
                  <ChevronLeft size={20} />
                </button>

                <button
                  aria-label="Next page"
                  disabled={page >= (data.totalPages || 1)}
                  onClick={() => setPage((value) => value + 1)}
                  className="glass rounded-xl p-3 disabled:opacity-30"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}