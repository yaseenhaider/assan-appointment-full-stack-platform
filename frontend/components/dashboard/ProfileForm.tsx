"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { Avatar } from "@/frontend/components/ui/Avatar";
import { RoleBadge } from "@/frontend/components/ui/Badges";
import { Notice } from "@/frontend/components/ui/Notice";
import { Spinner } from "@/frontend/components/ui/Spinner";
import { ChangePasswordCard } from "./ChangePasswordCard";
import { api } from "@/frontend/lib/api";
import { todayString } from "@/shared/dates";
import { SPECIALTIES } from "@/shared/constants";
import type { DoctorProfileDTO, ProfileDTO } from "@/shared/types";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function resizeImageToDataUrl(file: File, size = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process image"));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileForm({ profile, doctor }: { profile: ProfileDTO; doctor?: DoctorProfileDTO }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [avatar, setAvatar] = useState(profile.avatar ?? "");
  const [photoBusy, setPhotoBusy] = useState(false);

  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone,
    gender: profile.gender,
    dateOfBirth: profile.dateOfBirth,
    city: profile.city,
  });
  const [pro, setPro] = useState({
    specialty: doctor?.specialty ?? "",
    hospital: doctor?.hospital ?? "",
    experience: String(doctor?.experience ?? 0),
    fee: String(doctor?.fee ?? 0),
    bio: doctor?.bio ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const specialties =
    doctor && !SPECIALTIES.includes(pro.specialty) && pro.specialty
      ? [pro.specialty, ...SPECIALTIES]
      : SPECIALTIES;

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setMessage({ type: "error", text: "Please choose a JPG, PNG, or WebP image." });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setMessage({ type: "error", text: "Image must be under 5 MB." });
      return;
    }

    setPhotoBusy(true);
    setMessage(null);

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const result = await api("/api/profile", { method: "PATCH", body: { avatar: dataUrl } });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
      } else {
        setAvatar(dataUrl);
        setMessage({ type: "success", text: "Profile photo updated" });
        router.refresh();
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not upload photo",
      });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleRemovePhoto() {
    setPhotoBusy(true);
    setMessage(null);
    const result = await api("/api/profile", { method: "PATCH", body: { avatar: "" } });
    setPhotoBusy(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    setAvatar("");
    setMessage({ type: "success", text: "Profile photo removed" });
    router.refresh();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    const body = doctor
      ? {
          ...form,
          specialty: pro.specialty,
          hospital: pro.hospital,
          experience: Number(pro.experience) || 0,
          fee: Number(pro.fee) || 0,
          bio: pro.bio,
        }
      : form;

    const result = await api("/api/profile", { method: "PATCH", body });
    setSaving(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    setMessage({ type: "success", text: "Profile updated" });
    router.refresh();
  }

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <div>
    <form onSubmit={submit} className="space-y-6">
      <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={form.name || profile.name} src={avatar || undefined} size={72} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-slate-900">{form.name || profile.name}</p>
            <p className="truncate text-sm text-slate-500">{profile.email}</p>
            <div className="mt-2">
              <RoleBadge role={profile.role} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={photoBusy}
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-sm"
          >
            {photoBusy ? <Spinner className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            {avatar ? "Change photo" : "Upload photo"}
          </button>
          {avatar && (
            <button
              type="button"
              disabled={photoBusy}
              onClick={handleRemovePhoto}
              className="btn btn-danger btn-sm"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>

      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Personal information</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} required />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input" value={profile.email} disabled />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" className="input" value={form.phone} onChange={set("phone")} placeholder="03XX XXXXXXX" />
          </div>
          <div>
            <label className="label" htmlFor="city">City</label>
            <input id="city" className="input" value={form.city} onChange={set("city")} />
          </div>
          <div>
            <label className="label" htmlFor="gender">Gender</label>
            <select id="gender" className="input" value={form.gender} onChange={set("gender")}>
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dob">Date of birth</label>
            <input
              id="dob"
              type="date"
              max={todayString()}
              className="input"
              value={form.dateOfBirth}
              onChange={set("dateOfBirth")}
            />
          </div>
        </div>
      </section>

      {doctor && (
        <section className="card p-6">
          <h2 className="text-base font-semibold text-slate-900">Professional information</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="specialty">Specialty</label>
              <select
                id="specialty"
                className="input"
                value={pro.specialty}
                onChange={(e) => setPro({ ...pro, specialty: e.target.value })}
              >
                {specialties.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="hospital">Hospital or clinic</label>
              <input
                id="hospital"
                className="input"
                value={pro.hospital}
                onChange={(e) => setPro({ ...pro, hospital: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="experience">Experience (years)</label>
              <input
                id="experience"
                type="number"
                min={0}
                max={70}
                className="input"
                value={pro.experience}
                onChange={(e) => setPro({ ...pro, experience: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="fee">Consultation fee (PKR)</label>
              <input
                id="fee"
                type="number"
                min={0}
                className="input"
                value={pro.fee}
                onChange={(e) => setPro({ ...pro, fee: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="bio">About</label>
              <textarea
                id="bio"
                rows={4}
                maxLength={600}
                className="input resize-none"
                value={pro.bio}
                onChange={(e) => setPro({ ...pro, bio: e.target.value })}
              />
            </div>
          </div>
        </section>
      )}

      {message && <Notice type={message.type}>{message.text}</Notice>}

      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner />}
          Save changes
        </button>
      </div>
    </form>
    <ChangePasswordCard />
    </div>
  );
}
