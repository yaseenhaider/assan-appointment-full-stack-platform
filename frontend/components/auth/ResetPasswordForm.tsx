"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) {
      setError("Missing reset token. Request a new password reset link.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    const result = await api<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: { token, password, confirmPassword },
    });

    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(result.data.message);
    setTimeout(() => router.push("/login"), 1400);
  }

  return (
    <div className="card w-full max-w-md p-8">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900">Set new password</h1>
      <p className="mt-1 text-sm text-slate-500">Choose a strong password for your account</p>

      {error && (
        <div className="mt-5">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {success && (
        <div className="mt-5">
          <Notice type="success">{success}</Notice>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="password">New password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              className="input pr-10"
              placeholder="8+ characters"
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

        <div>
          <label className="label" htmlFor="confirmPassword">Confirm password</label>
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

        <button type="submit" className="btn btn-primary w-full" disabled={loading || !token}>
          {loading && <Spinner />}
          Update password
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
