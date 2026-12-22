"use client";

import { useState } from "react";
import Link from "next/link";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [devLink, setDevLink] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    setDevLink("");

    const result = await api<{ message: string; devResetUrl?: string }>(
      "/api/auth/forgot-password",
      { method: "POST", body: { email } }
    );

    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(result.data.message);
    if (result.data.devResetUrl) {
      setDevLink(result.data.devResetUrl);
    }
  }

  return (
    <div className="card w-full max-w-md p-8">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900">Forgot password</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter your account email to receive a reset link
      </p>

      {error && (
        <div className="mt-5">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {success && (
        <div className="mt-5 space-y-3">
          <Notice type="success">{success}</Notice>
          {devLink && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
              <p className="font-medium">SMTP not configured — local reset link:</p>
              <Link href={devLink} className="mt-1 block break-all underline">
                {devLink}
              </Link>
            </div>
          )}
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-4">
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

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading && <Spinner />}
          Send reset link
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Remember your password?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
