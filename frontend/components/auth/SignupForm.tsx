"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Stethoscope, UserRound } from "lucide-react";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { SocialButtons } from "./SocialButtons";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";

export function SignupForm() {
  const router = useRouter();
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const result = await api<{ redirectTo: string }>("/api/auth/register", {
      method: "POST",
      body: { name, email, password, confirmPassword, role },
    });

    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }

    router.push(result.data.redirectTo);
    router.refresh();
  }

  return (
    <div className="card w-full max-w-md p-8">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900">Create account</h1>
      <p className="mt-1 text-sm text-slate-500">Choose your account type to get started</p>

      <div className="mt-5 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Account type">
        {(
          [
            { value: "patient", label: "Patient", icon: UserRound },
            { value: "doctor", label: "Doctor", icon: Stethoscope },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = role === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setRole(item.value)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        <SocialButtons role={role} />
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or sign up with email
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      {error && (
        <div className="mb-5">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            className="input"
            placeholder={role === "doctor" ? "Dr. Ayesha Khan" : "Haider Ali"}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                className="input pr-9"
                placeholder="8+ characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="confirmPassword">Confirm</label>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading && <Spinner />}
          Create account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
