"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { RoleBadge } from "@/frontend/components/ui/Badges";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { ConfirmDialog } from "@/frontend/components/ui/Modal";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { api } from "@/frontend/lib/api";
import { cn } from "@/frontend/lib/cn";
import { formatDate } from "@/frontend/lib/format";
import type { UserDTO, UserRole } from "@/shared/types";

interface UsersResponse {
  users: UserDTO[];
  pagination: { total: number; page: number; totalPages: number };
}

const ROLE_FILTERS: { label: string; value: "" | UserRole }[] = [
  { label: "All", value: "" },
  { label: "Patients", value: "patient" },
  { label: "Doctors", value: "doctor" },
  { label: "Admins", value: "admin" },
];

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState<"" | UserRole>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [change, setChange] = useState<{ user: UserDTO; role: UserRole } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (debounced) params.set("search", debounced);
    if (role) params.set("role", role);

    const result = await api<UsersResponse>(`/api/admin/users?${params}`);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setData(result.data);
  }, [page, debounced, role]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmChange() {
    if (!change) return;
    setSaving(true);
    const result = await api(`/api/admin/users/${change.user.id}/role`, {
      method: "PATCH",
      body: { role: change.role },
    });
    setSaving(false);
    setChange(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
    router.refresh();
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input pl-10"
            placeholder="Search name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {ROLE_FILTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setRole(item.value);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                role === item.value ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-5 pt-4">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Spinner /> Loading users
        </div>
      ) : data && data.users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try a different search or filter." />
      ) : (
        <div className={cn("overflow-x-auto transition-opacity", loading && "opacity-60")}>
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-slate-100">
              <tr>
                <th className="th">User</th>
                <th className="th">Role</th>
                <th className="th">Joined</th>
                <th className="th text-right">Change role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.users.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <tr key={user.id} className="transition-colors hover:bg-slate-50/60">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={user.name} src={user.avatar} size={36} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {user.name}
                            {isSelf && <span className="ml-2 text-xs font-normal text-slate-400">You</span>}
                          </p>
                          <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="td whitespace-nowrap">{formatDate(user.createdAt.slice(0, 10))}</td>
                    <td className="td text-right">
                      <select
                        aria-label={`Change role for ${user.name}`}
                        className="input w-auto py-1.5 text-xs"
                        value={user.role}
                        disabled={isSelf}
                        onChange={(e) => setChange({ user, role: e.target.value as UserRole })}
                      >
                        <option value="patient">Patient</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pagination.total > 0 && (
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-sm text-slate-500">
          <span>
            Page {data.pagination.page} of {data.pagination.totalPages} · {data.pagination.total} users
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= data.pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={change !== null}
        title="Change role"
        message={change ? `Change ${change.user.name} from ${change.user.role} to ${change.role}?` : ""}
        confirmLabel="Change role"
        loading={saving}
        onConfirm={confirmChange}
        onClose={() => setChange(null)}
      />
    </div>
  );
}
