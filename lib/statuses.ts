// Canonical application statuses accepted by the backend
// (see APPLICATION_STATUSES in bluepine-loans-backend/src/services/applicationService.ts)
export const APPLICATION_STATUSES = [
  // "bank_verification_pending",
  // "bank_verification_completed",
  "bank_reverification",
  "request_a_call",
  "funded",
  "declined_pb",
  "declined_hd",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// Statuses a reviewer may set (admins may set any). Keep in sync with
// REVIEWER_STATUSES in bluepine-loans-backend/src/routes/admin.ts
export const REVIEWER_STATUSES: readonly ApplicationStatus[] = [
  "bank_reverification",
  "declined_pb",
  "declined_hd",
];

export function statusesForRole(role?: string | null): readonly ApplicationStatus[] {
  return role === "reviewer" ? REVIEWER_STATUSES : APPLICATION_STATUSES;
}

export const STATUS_LABELS: Record<string, string> = {
  bank_verification_pending: "Verification Pending",
  bank_verification_completed: "Verification Completed",
  bank_verification_in_progress: "Verification In Progress",
  bank_verification_failed: "Verification Failed",
  deposit_in_progress: "Deposit In Progress",
  bank_reverification: "Re-verification",
  request_a_call: "Request a Call",
  funded: "Funded",
  declined_pb: "Declined (PB)",
  declined_hd: "Declined (HD)",
  declined: "Declined",
  pending: "Pending",
  reviewing: "Reviewing",
  approved: "Approved",
};

export function statusLabel(status?: string | null): string {
  if (!status) return "—";
  return STATUS_LABELS[status] ?? status;
}

// Tailwind classes per status "tone"
export function statusTone(status?: string | null): string {
  switch (status) {
    case "funded":
    case "bank_verification_completed":
    case "approved":
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    case "declined":
    case "declined_pb":
    case "declined_hd":
    case "bank_verification_failed":
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    case "bank_reverification":
    case "request_a_call":
    case "deposit_in_progress":
    case "bank_verification_in_progress":
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
    default:
      return "bg-brand-50 text-brand-700 ring-brand-600/20";
  }
}
