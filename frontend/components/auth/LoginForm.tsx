"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { SocialButtons } from "./SocialButtons";
import { api } from "@/frontend/lib/api";

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local.",
  access_denied: "Sign-in was cancelled.",
  google_failed: "Google sign-in failed. Please try again.",
};

function safeRedirect(from: string | null, fallback: string): string {
  if (from && from.startsWith("/") && !from.startsWith("//")) return from;
  return fallback;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const oauthError = params.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const displayError = error || (oauthError ? OAUTH_ERRORS[oauthError] ?? "Sign-in failed." : "");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const result = await api<{ redirectTo: string }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });

    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }

    router.push(safeRedirect(params.get("from"), result.data.redirectTo));
    router.refresh();
  }

  return (
    <div className="card w-full max-w-md p-8">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">Continue to your dashboard</p>

      <div className="mt-6">
        <SocialButtons />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or continue with email
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      {displayError && (
        <div className="mb-5">
          <Notice type="error">{displayError}</Notice>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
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

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0" htmlFor="password">Password</label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="input pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading && <Spinner />}
          Sign in
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        No account?{" "}
        <Link href="/signup" className="font-medium text-blue-600 hover:text-blue-700">
          Create account
        </Link>
      </p>
    </div>
  );
}
