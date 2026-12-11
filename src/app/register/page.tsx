"use client";

import {
  Suspense,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  UserRound,
  BriefcaseBusiness,
  ArrowRight,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import PasswordInput from "@/components/auth/PasswordInput";

type Role = "CANDIDATE" | "RECRUITER";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [role, setRole] = useState<Role>(
    searchParams.get("role") === "RECRUITER"
      ? "RECRUITER"
      : "CANDIDATE"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          role,
          companyName:
            role === "RECRUITER" ? companyName : undefined,
          password,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Registration failed"
        );
      }

      setPassword("");
      setConfirmPassword("");

      if (data.pendingApproval) {
        setPendingApproval(true);
        return;
      }

      toast.success("Account created successfully");
      router.replace("/login");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  }

  if (pendingApproval) {
    return (
      <AuthShell>
        <div className="glass rounded-3xl p-8 text-center">
          <CheckCircle2
            size={60}
            className="mx-auto mb-6 text-emerald-400"
          />

          <h1 className="text-3xl font-bold">
            Registration successful
          </h1>

          <p className="my-5 leading-7 text-slate-400">
            Your recruiter account has been created.
            You can sign in after an administrator
            approves your account.
          </p>

          <Link href="/login" className="primary-button w-full">
            Go to sign in
            <ArrowRight size={18} />
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-bold sm:text-4xl">
        Create your account
      </h1>

      <p className="mb-7 mt-3 text-slate-400">
        Start your journey with HireFlow Pro.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              {
                value: "CANDIDATE",
                title: "Candidate",
                icon: UserRound,
              },
              {
                value: "RECRUITER",
                title: "Recruiter",
                icon: BriefcaseBusiness,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={role === item.value}
              onClick={() => setRole(item.value)}
              className={`flex flex-col items-center gap-3 rounded-xl border p-4 transition ${
                role === item.value
                  ? "border-violet-500 bg-violet-500/15 text-violet-300"
                  : "border-white/10 bg-white/5 text-slate-400"
              }`}
            >
              <item.icon size={25} />
              <span className="text-sm font-semibold">
                {item.title}
              </span>
            </button>
          ))}
        </div>

        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm"
          >
            Full name
          </label>

          <input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            className="auth-input"
            required
            minLength={2}
            maxLength={80}
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm"
          >
            Email address
          </label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="auth-input"
            required
            maxLength={254}
          />
        </div>

        {role === "RECRUITER" && (
          <div>
            <label
              htmlFor="companyName"
              className="mb-2 block text-sm"
            >
              Company name
            </label>

            <input
              id="companyName"
              value={companyName}
              onChange={(event) =>
                setCompanyName(event.target.value)
              }
              placeholder="Enter company name"
              autoComplete="organization"
              className="auth-input"
              required
              minLength={2}
              maxLength={120}
            />

            <p className="mt-2 text-xs text-amber-400">
              Recruiter accounts require admin approval.
            </p>
          </div>
        )}

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm"
          >
            Password
          </label>

          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
          />

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Minimum 8 characters with uppercase, lowercase,
            number and special character.
          </p>
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-2 block text-sm"
          >
            Confirm password
          </label>

          <PasswordInput
            id="confirmPassword"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Confirm your password"
            autoComplete="new-password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="primary-button w-full"
        >
          {loading ? (
            <>
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight size={19} />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-violet-400"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <LoaderCircle className="animate-spin text-violet-400" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}