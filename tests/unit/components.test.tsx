import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CalendarDays } from "lucide-react";
import { RoleBadge, StatusBadge } from "@/frontend/components/ui/Badges";
import { StatCard } from "@/frontend/components/ui/StatCard";
import { EmptyState } from "@/frontend/components/ui/EmptyState";
import { Notice } from "@/frontend/components/ui/Notice";
import { DoctorDirectory } from "@/frontend/components/patient/DoctorDirectory";
import type { DoctorDTO } from "@/shared/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard/patient/doctors",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_DOCTORS: DoctorDTO[] = [
  {
    id: "doc-1",
    name: "Dr. Muhammad Ahmad, MD",
    email: "muhammad.ahmad@assan.com",
    city: "Sahiwal",
    specialty: "Medical Specialist & Endocrinologist",
    hospital: "National Hospital and Diagnostics, Sahiwal",
    experience: 10,
    fee: 2500,
    bio: "Board-qualified Medical Specialist and Endocrinologist.",
    workingDays: [1, 2, 3, 4, 5, 6],
    startTime: "17:00",
    endTime: "19:30",
    slotMinutes: 30,
    acceptingBookings: true,
  },
  {
    id: "doc-2",
    name: "Dr. Ayesha Sajjad",
    email: "ayesha.sajjad@assan.com",
    city: "Sahiwal",
    phone: "0315 0402122",
    specialty: "Dermatology",
    hospital: "23-C Main Fateh Sher Road, Sahiwal",
    experience: 8,
    fee: 2000,
    bio: "Consultant Dermatologist specializing in clinical dermatology.",
    workingDays: [1, 2, 3, 4, 5, 6],
    startTime: "09:00",
    endTime: "17:00",
    slotMinutes: 30,
    acceptingBookings: true,
  },
];

describe("React UI Component Unit Tests (React Testing Library)", () => {
  it("renders StatusBadge and RoleBadge accurately", () => {
    render(
      <div>
        <StatusBadge status="Confirmed" />
        <StatusBadge status="Rejected" />
        <RoleBadge role="doctor" />
      </div>
    );
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    expect(screen.getByText("doctor")).toBeInTheDocument();
  });

  it("renders StatCard KPI value and label", () => {
    render(<StatCard label="Upcoming" value={4} icon={CalendarDays} tone="blue" />);
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("renders EmptyState and Notice alerts with ARIA roles", () => {
    render(
      <div>
        <EmptyState icon={CalendarDays} title="No appointments yet" description="Book your first visit." />
        <Notice type="error">Invalid email or password</Notice>
      </div>
    );
    expect(screen.getByText("No appointments yet")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("filters doctors by search query and opens DoctorDetailModal on card click", () => {
    render(<DoctorDirectory doctors={SAMPLE_DOCTORS} />);

    expect(screen.getByText("Dr. Muhammad Ahmad, MD")).toBeInTheDocument();
    expect(screen.getByText("Dr. Ayesha Sajjad")).toBeInTheDocument();

    // Search for Dermatology
    const searchInput = screen.getByLabelText("Search doctors");
    fireEvent.change(searchInput, { target: { value: "Ayesha" } });
    expect(screen.queryByText("Dr. Muhammad Ahmad, MD")).not.toBeInTheDocument();
    expect(screen.getByText("Dr. Ayesha Sajjad")).toBeInTheDocument();

    // Open doctor detail popup
    fireEvent.click(screen.getByText("Details"));
    expect(screen.getByRole("dialog", { name: "Doctor profile" })).toBeInTheDocument();
    expect(screen.getByText("0315 0402122")).toBeInTheDocument();
    expect(screen.getByText("Clinical Profile")).toBeInTheDocument();
  });
});
