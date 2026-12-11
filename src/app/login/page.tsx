"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import {
  ArrowRight,
  BriefcaseBusiness,
  LoaderCircle,
} from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import PasswordInput from "@/components/auth/PasswordInput";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      const allowedRoutes = [
        "/admin",
        "/recruiter",
        "/candidate",
      ];

      if (!allowedRoutes.includes(data.redirectTo)) {
        throw new Error("Invalid account destination");
      }

      toast.success("Welcome back!");

      window.location.assign(data.redirectTo);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );

      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <div className="mb-7 inline-flex rounded-2xl bg-violet-500/15 p-4 text-violet-400">
        <BriefcaseBusiness size={30} />
      </div>

      <h1 className="text-4xl font-bold">
        Welcome back
      </h1>

      <p className="mb-8 mt-3 text-slate-400">
        Sign in to your HireFlow Pro account.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium"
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

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium"
          >
            Password
          </label>

          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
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
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight size={19} />
            </>
          )}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-violet-400 hover:text-violet-300"
        >
          Create account
        </Link>
      </p>
    </AuthShell>
  );
}