"use client";

import { useState } from "react";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    const result = await api<{ message: string }>("/api/profile/password", {
      method: "PATCH",
      body: { currentPassword, newPassword, confirmPassword },
    });

    setSaving(false);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage({ type: "success", text: result.data.message });
  }

  return (
    <form onSubmit={submit} className="card mt-6 space-y-5 p-6">
      <h2 className="text-base font-semibold text-slate-900">Change password</h2>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="currentPassword">Current password</label>
          <input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="newPassword">New password</label>
          <input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="input"
            placeholder="8+ characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="confirmNewPassword">Confirm new password</label>
          <input
            id="confirmNewPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
      </div>

      {message && <Notice type={message.type}>{message.text}</Notice>}

      <div className="flex justify-end">
        <button type="submit" className="btn btn-secondary" disabled={saving}>
          {saving && <Spinner />}
          Update password
        </button>
      </div>
    </form>
  );
}
