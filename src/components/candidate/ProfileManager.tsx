"use client";

import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  UserRound,
  FileText,
  Upload,
  Download,
  Save,
  LoaderCircle,
} from "lucide-react";

interface Profile {
  headline: string;
  bio: string;
  location: string;
  education: string;
  experience: number;
  skills: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

const initialProfile: Profile = {
  headline: "",
  bio: "",
  location: "",
  education: "",
  experience: 0,
  skills: "",
  linkedin: "",
  github: "",
  portfolio: "",
};

const fields = [
  { name: "headline", label: "Professional Headline", max: 150 },
  { name: "location", label: "Location", max: 150 },
  { name: "education", label: "Education", max: 500 },
  { name: "linkedin", label: "LinkedIn URL", max: 500 },
  { name: "github", label: "GitHub URL", max: 500 },
  { name: "portfolio", label: "Portfolio URL", max: 500 },
] as const;

export default function ProfileManager({
  resumeOnly = false,
}: {
  resumeOnly?: boolean;
}) {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [hasResume, setHasResume] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/candidate/profile", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load profile");
        }

        const data = result.profile;

        if (data) {
          setProfile({
            headline: data.headline || "",
            bio: data.bio || "",
            location: data.location || "",
            education: data.education || "",
            experience: data.experience || 0,
            skills: (data.skills || []).join(", "),
            linkedin: data.linkedin || "",
            github: data.github || "",
            portfolio: data.portfolio || "",
          });
        }

        setHasResume(Boolean(result.hasResume));
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load profile"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  function update<K extends keyof Profile>(
    key: K,
    value: Profile[K]
  ) {
    setProfile((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      const skills = profile.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      const response = await fetch("/api/candidate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          skills,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Profile update failed");
      }

      toast.success(result.message);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Update failed"
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (uploading) return;

    if (!file) {
      toast.error("Select a PDF resume");
      return;
    }

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf") ||
      file.size > 4 * 1024 * 1024
    ) {
      toast.error("Select a PDF smaller than 4 MB");
      return;
    }

    const formElement = event.currentTarget;

    setUploading(true);

    try {
      const form = new FormData();
      form.append("resume", file);

      const response = await fetch("/api/candidate/profile", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Upload failed");
      }

      setHasResume(true);
      setFile(null);
      formElement.reset();
      toast.success(result.message);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Upload failed"
      );
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <LoaderCircle className="animate-spin text-violet-400" size={36} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass rounded-2xl p-6 text-red-400">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-3 text-sm text-violet-400">
          Candidate Workspace
        </p>

        <h1 className="text-3xl font-bold sm:text-4xl">
          {resumeOnly ? "My Resume" : "My Profile"}
        </h1>

        <p className="mt-3 text-slate-400">
          Manage your professional information and resume.
        </p>
      </header>

      {!resumeOnly && (
        <form
          onSubmit={saveProfile}
          className="glass space-y-6 rounded-2xl p-6"
        >
          <h2 className="flex items-center gap-3 text-xl font-bold">
            <UserRound className="text-violet-400" />
            Professional Information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            {fields.map((field) => (
              <label key={field.name} className="block">
                <span className="mb-2 block text-sm text-slate-300">
                  {field.label}
                </span>

                <input
                  value={profile[field.name]}
                  maxLength={field.max}
                  onChange={(event) =>
                    update(field.name, event.target.value)}
                  className="auth-input w-full"
                />
              </label>
            ))}

            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">
                Experience (Years)
              </span>

              <input
                type="number"
                min={0}
                max={50}
                step={1}
                required
                value={profile.experience}
                onChange={(event) =>
                  update("experience", Number(event.target.value))}
                className="auth-input w-full"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">
                Skills (Comma Separated)
              </span>

              <input
                value={profile.skills}
                maxLength={3100}
                placeholder="React, Node.js, MongoDB, TypeScript"
                onChange={(event) =>
                  update("skills", event.target.value)}
                className="auth-input w-full"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
              Professional Summary
            </span>

            <textarea
              rows={6}
              maxLength={3000}
              value={profile.bio}
              onChange={(event) => update("bio", event.target.value)}
              className="auth-input w-full resize-y"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {Array.from(
              new Set(
                profile.skills
                  .split(",")
                  .map((skill) => skill.trim())
                  .filter(Boolean)
              )
            ).map((skill) => (
              <span
                key={skill}
                className="rounded-lg bg-violet-500/10 px-3 py-2 text-xs text-violet-400"
              >
                {skill}
              </span>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="primary-button disabled:opacity-50"
          >
            {saving
              ? <LoaderCircle size={18} className="animate-spin" />
              : <Save size={18} />}
            Save Profile
          </button>
        </form>
      )}

      <section className="glass space-y-6 rounded-2xl p-6">
        <h2 className="flex items-center gap-3 text-xl font-bold">
          <FileText className="text-violet-400" />
          Resume Management
        </h2>

        <div className="rounded-xl border border-dashed border-violet-500/30 bg-violet-500/5 p-6">
          <p className="font-semibold">
            {hasResume ? "Resume Uploaded" : "No Resume Uploaded"}
          </p>

          <p className="mt-2 text-sm text-slate-400">
            PDF only. Maximum file size: 4 MB.
            Your resume is stored privately.
          </p>

          {hasResume && (
            <a
              href="/api/candidate/profile?download=1"
              download
              className="primary-button mt-5"
            >
              <Download size={18} />
              Download Resume
            </a>
          )}
        </div>

        <form onSubmit={uploadResume} className="space-y-5">
          <label className="block">
            <span className="mb-3 block text-sm text-slate-300">
              {hasResume ? "Replace Resume" : "Upload Resume"}
            </span>

            <input
              type="file"
              accept=".pdf,application/pdf"
              required
              onChange={(event) =>
                setFile(event.target.files?.[0] || null)}
              className="auth-input w-full"
            />
          </label>

          {file && (
            <p className="break-all text-sm text-slate-400">
              {file.name} - {(file.size / 1024).toFixed(1)} KB
            </p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="primary-button disabled:opacity-50"
          >
            {uploading
              ? <LoaderCircle size={18} className="animate-spin" />
              : <Upload size={18} />}
            {uploading ? "Uploading..." : "Upload Resume"}
          </button>
        </form>
      </section>
    </div>
  );
}