"use client";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

import toast from "react-hot-toast";

import {
  Users,
  UserRound,
  BriefcaseBusiness,
  ShieldCheck,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  CheckCircle2,
  Ban,
  Clock3,
} from "lucide-react";

type Role = "ADMIN" | "RECRUITER" | "CANDIDATE";

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;

  recruiterProfile: {
    companyName: string;
  } | null;
}

interface Stats {
  totalUsers: number;
  candidates: number;
  recruiters: number;
  inactiveRecruiters: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const initialStats: Stats = {
  totalUsers: 0,
  candidates: 0,
  recruiters: 0,
  inactiveRecruiters: 0,
};

const roleColors = {
  ADMIN: "bg-violet-500/10 text-violet-400",
  RECRUITER: "bg-cyan-500/10 text-cyan-400",
  CANDIDATE: "bg-blue-500/10 text-blue-400",
};

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);

  const [stats, setStats] = useState(initialStats);

  const [pagination, setPagination] =
    useState<Pagination>({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    });

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  const loadUsers = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search,
          role,
          status,
          page: String(page),
        });

        const response = await fetch(
          `/api/admin/users?${params}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load users"
          );
        }

        if (signal.aborted) return;

        setUsers(data.users);
        setStats(data.stats);
        setPagination(data.pagination);
      } catch (error) {
        if (signal.aborted) return;

        setUsers([]);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load users"
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [search, role, status, page]
  );

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      void loadUsers(controller.signal);
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadUsers, refreshKey]);

  async function updateStatus(user: User) {
    if (updatingId || user.role === "ADMIN") return;

    const nextStatus = !user.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Activate ${user.name}'s account?`
        : `Deactivate ${user.name}'s account? Existing sessions will be revoked.`
    );

    if (!confirmed) return;

    setUpdatingId(user.id);

    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          userId: user.id,
          isActive: nextStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Account update failed"
        );
      }

      toast.success(data.message);

      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Account update failed"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setRole("ALL");
    setStatus("ALL");
    setPage(1);
  }

  const cards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "bg-violet-500/15 text-violet-400",
    },
    {
      label: "Candidates",
      value: stats.candidates,
      icon: UserRound,
      color: "bg-blue-500/15 text-blue-400",
    },
    {
      label: "Recruiters",
      value: stats.recruiters,
      icon: BriefcaseBusiness,
      color: "bg-cyan-500/15 text-cyan-400",
    },
    {
      label: "Inactive Recruiters",
      value: stats.inactiveRecruiters,
      icon: Clock3,
      color: "bg-amber-500/15 text-amber-400",
    },
  ];

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm text-violet-400">
            <ShieldCheck size={17} />
            Administration
          </div>

          <h1 className="text-3xl font-bold sm:text-4xl">
            User Management
          </h1>

          <p className="mt-3 text-sm text-slate-400">
            Manage platform accounts and recruiter approvals.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
          className="glass flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-50"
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
          <div
            key={card.label}
            className="glass rounded-2xl p-5 sm:p-6"
          >
            <div className={`inline-flex rounded-xl p-3 ${card.color}`}>
              <card.icon size={23} />
            </div>

            <p className="mt-5 text-sm text-slate-400">
              {card.label}
            </p>

            <p className="mt-2 text-3xl font-bold">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* FILTERS */}

      <section className="glass rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Registered Accounts
          </h2>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRole("RECRUITER");
              setStatus("INACTIVE");
              setPage(1);
            }}
            className="flex items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-400"
          >
            <Clock3 size={16} />
            Review inactive recruiters
          </button>
        </div>

        <div className="my-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              aria-label="Search users"
              placeholder="Search name or email..."
              maxLength={100}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="auth-input pl-10"
            />
          </div>

          <select
            value={role}
            aria-label="Filter by role"
            onChange={(event) => {
              setRole(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="RECRUITER">Recruiter</option>
            <option value="CANDIDATE">Candidate</option>
          </select>

          <select
            value={status}
            aria-label="Filter by status"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="auth-input"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-400 hover:bg-white/5"
          >
            Reset Filters
          </button>
        </div>

        {/* USER TABLE */}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle
              size={32}
              className="animate-spin text-violet-400"
            />
          </div>
        ) : error ? (
          <div className="rounded-xl bg-red-500/10 p-6 text-center text-red-400">
            {error}
          </div>
        ) : users.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <Users
              size={42}
              className="mb-4 text-slate-600"
            />

            <h3 className="font-semibold">
              No users found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-4">User</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Company</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Joined</th>
                  <th className="px-4 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-white/5 transition hover:bg-white/[0.025]"
                  >
                    <td className="px-4 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 font-bold text-violet-300">
                          {user.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="max-w-52 truncate text-sm font-semibold">
                            {user.name}
                          </p>

                          <p className="mt-1 max-w-52 truncate text-xs text-slate-500">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${roleColors[user.role]}`}>
                        {user.role}
                      </span>
                    </td>

                    <td className="px-4 py-5 text-sm text-slate-400">
                      {user.recruiterProfile?.companyName || "—"}
                    </td>

                    <td className="px-4 py-5">
                      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs ${
                        user.isActive
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />

                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-5 text-sm text-slate-400">
                      {new Date(user.createdAt).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </td>

                    <td className="px-4 py-5">
                      {user.role === "ADMIN" ? (
                        <span className="flex items-center gap-2 text-xs text-slate-500">
                          <ShieldCheck size={15} />
                          Protected
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingId !== null}
                          onClick={() => updateStatus(user)}
                          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                            user.isActive
                              ? "bg-red-500/10 text-red-400 hover:bg-red-500/20"
                              : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                          }`}
                        >
                          {updatingId === user.id ? (
                            <LoaderCircle
                              size={15}
                              className="animate-spin"
                            />
                          ) : user.isActive ? (
                            <Ban size={15} />
                          ) : (
                            <CheckCircle2 size={15} />
                          )}

                          {user.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}

        {!loading && !error && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              {pagination.total} matching accounts
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
                className="glass rounded-lg p-2.5 disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm text-slate-400">
                Page {page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="glass rounded-lg p-2.5 disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}