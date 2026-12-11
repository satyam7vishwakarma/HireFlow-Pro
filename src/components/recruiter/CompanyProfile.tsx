"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Building2, Save, LoaderCircle } from "lucide-react";
import toast from "react-hot-toast";

interface Company {
  companyName: string;
  website: string;
  industry: string;
  companySize: string;
  description: string;
  location: string;
}

const initialCompany: Company = {
  companyName: "",
  website: "",
  industry: "",
  companySize: "",
  description: "",
  location: "",
};

const fields = [
  {
    key: "companyName",
    label: "Company Name",
    placeholder: "Your company name",
    max: 120,
  },
  {
    key: "website",
    label: "Company Website",
    placeholder: "https://example.com",
    max: 500,
  },
  {
    key: "industry",
    label: "Industry",
    placeholder: "Information Technology",
    max: 120,
  },
  {
    key: "location",
    label: "Company Location",
    placeholder: "Mumbai, India",
    max: 150,
  },
] as const;

export default function CompanyProfile() {
  const [company, setCompany] = useState<Company>(initialCompany);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/recruiter/company", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load company");
        }

        if (result.profile) {
          const data = result.profile;

          setCompany({
            companyName: data.companyName || "",
            website: data.website || "",
            industry: data.industry || "",
            companySize: data.companySize || "",
            description: data.description || "",
            location: data.location || "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Request failed");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();

    return () => controller.abort();
  }, []);

  function update(key: keyof Company, value: string) {
    setCompany((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      const response = await fetch("/api/recruiter/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(company),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed");
      }

      toast.success(result.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <LoaderCircle size={36} className="animate-spin text-violet-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass rounded-xl p-6 text-red-400">{error}</div>
    );
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-2 text-sm text-violet-400">Recruiter Workspace</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Company Profile</h1>
        <p className="mt-3 text-slate-400">
          Manage your organization and employer information.
        </p>
      </header>

      <section className="glass flex flex-wrap items-center gap-5 rounded-2xl p-7">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700">
          <Building2 size={36} />
        </div>

        <div>
          <h2 className="text-2xl font-bold">
            {company.companyName || "Your Company"}
          </h2>

          <p className="mt-2 text-slate-400">
            {company.industry || "Industry not specified"}
          </p>

          <p className="mt-1 text-sm text-slate-400">{company.location}</p>
        </div>
      </section>

      <form onSubmit={save} className="glass space-y-6 rounded-2xl p-6">
        <h2 className="text-xl font-bold">Company Information</h2>

        <div className="grid gap-5 md:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block">
              <span className="mb-2 block text-sm text-slate-300">
                {field.label}
              </span>

              <input
                value={company[field.key]}
                required={field.key === "companyName"}
                maxLength={field.max}
                placeholder={field.placeholder}
                onChange={(event) => update(field.key, event.target.value)}
                className="auth-input w-full"
              />
            </label>
          ))}

          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
              Company Size
            </span>

            <select
              value={company.companySize}
              onChange={(event) => update("companySize", event.target.value)}
              className="auth-input w-full"
            >
              {[
                "",
                "1-10 employees",
                "11-50 employees",
                "51-200 employees",
                "201-500 employees",
                "501-1000 employees",
                "1000+ employees",
              ].map((size) => (
                <option key={size} value={size}>
                  {size || "Select company size"}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm text-slate-300">
            About Company
          </span>

          <textarea
            rows={7}
            maxLength={3000}
            value={company.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Describe your company, culture and mission..."
            className="auth-input w-full resize-y"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="primary-button disabled:opacity-50"
        >
          {saving
            ? <LoaderCircle size={18} className="animate-spin" />
            : <Save size={18} />}
          {saving ? "Saving..." : "Save Company Profile"}
        </button>
      </form>
    </div>
  );
}