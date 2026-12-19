"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  deleteApplication,
  downloadBlob,
  getApplication,
  revealSensitive,
  updateApplication,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { statusesForRole, statusLabel } from "@/lib/statuses";
import {
  Alert,
  Button,
  Card,
  Modal,
  Spinner,
  StatusBadge,
} from "@/components/ui";
import {
  IconChevronLeft,
  IconDownload,
  IconEye,
  IconTrash,
} from "@/components/Icons";

type Dict = Record<string, unknown>;

function str(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  return String(v);
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink break-words">{value}</dd>
    </div>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {action}
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </dl>
    </Card>
  );
}

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const canReveal = user?.role === "admin" || user?.role === "reviewer";
  const canEditStatus = user?.role === "admin" || user?.role === "reviewer";
  const allowedStatuses = statusesForRole(user?.role);

  const [app, setApp] = useState<Dict | null>(null);
  const [bank, setBank] = useState<Dict | null>(null);
  const [audit, setAudit] = useState<Dict[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [statusValue, setStatusValue] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [revealed, setRevealed] = useState<{
    ssn: string | null;
    driverLicense: string | null;
    accountNumber: string | null;
  } | null>(null);
  const [revealing, setRevealing] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  console.log("ApplicationDetailPage rendered with id:", bank); // Debugging log

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getApplication(id)
      .then((res) => {
        setApp(res.application);
        setBank(res.bankVerification);
        setAudit(res.auditLog || []);
        setStatusValue(String(res.application.status || ""));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveStatus() {
    if (!statusValue || statusValue === app?.status) return;
    setSavingStatus(true);
    setError(null);
    setNotice(null);
    try {
      const res = await updateApplication(id, { status: statusValue });
      setNotice(res.message || "Status updated.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  }

  async function onReveal() {
    setRevealing(true);
    setError(null);
    try {
      const res = await revealSensitive(id);
      setRevealed({
        ssn: res.ssn,
        driverLicense: res.driverLicense,
        accountNumber: res.accountNumber,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reveal data");
    } finally {
      setRevealing(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    try {
      await deleteApplication(id);
      router.push("/applications");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  async function onDownloadAgreement() {
    try {
      await downloadBlob(
        `/admin/applications/${encodeURIComponent(id)}/download-loan-agreement`,
        `loan-agreement-${id}.pdf`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-brand-600">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error && !app) {
    return (
      <div className="space-y-4">
        <Link
          href="/applications"
          className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline"
        >
          <IconChevronLeft className="h-4 w-4" /> Back to applications
        </Link>
        <Alert tone="error">{error}</Alert>
      </div>
    );
  }

  if (!app) return null;

  const name = `${str(app.first_name)} ${str(app.last_name)}`.trim();

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/applications"
          className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline"
        >
          <IconChevronLeft className="h-4 w-4" /> Applications
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-ink">{name || "—"}</h1>
            <StatusBadge status={String(app.status)} />
          </div>
          <p className="mt-1 text-sm text-muted">
            Application #{str(app.application_id)} · Submitted{" "}
            {formatDateTime(String(app.created_at))}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onDownloadAgreement}>
            <IconDownload className="h-4 w-4" /> Loan agreement
          </Button>
          {isAdmin && (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <IconTrash className="h-4 w-4" /> Delete
            </Button>
          )}
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {/* Status control */}
      {canEditStatus && (
        <Card className="p-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">
                Update status
              </span>
              <select
                value={statusValue}
                onChange={(e) => setStatusValue(e.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              >
                {Boolean(app.status) &&
                  !(allowedStatuses as readonly string[]).includes(
                    String(app.status),
                  ) && (
                    <option value={String(app.status)}>
                      {statusLabel(String(app.status))}
                    </option>
                  )}
                {allowedStatuses.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
            </label>
            <Button
              onClick={saveStatus}
              loading={savingStatus}
              disabled={statusValue === app.status}
            >
              Save status
            </Button>
            <p className="text-xs text-muted">
              The applicant is emailed on certain status changes.
            </p>
          </div>
        </Card>
      )}

      <Section title="Applicant">
        <Field label="First name" value={str(app.first_name)} />
        <Field label="Last name" value={str(app.last_name)} />
        <Field label="Email" value={str(app.email)} />
        <Field label="Phone" value={str(app.phone)} />
        <Field label="Date of birth" value={str(app.date_of_birth)} />
        <Field
          label="SSN"
          value={
            revealed ? (
              <span className="font-mono">{str(revealed.ssn)}</span>
            ) : (
              str(app.ssn_decrypted ?? app.ssn_encrypted)
            )
          }
        />
        <Field
          label="Driver's license"
          value={
            revealed ? (
              <span className="font-mono">{str(revealed.driverLicense)}</span>
            ) : (
              str(app.dl_decrypted ?? app.dl_number_encrypted)
            )
          }
        />
        <Field label="DL state" value={str(app.dl_state)} />
      </Section>

      <Section title="Address">
        <Field label="Street" value={str(app.street_address)} />
        <Field label="Line 2" value={str(app.address_line2)} />
        <Field label="City" value={str(app.city)} />
        <Field label="State" value={str(app.state)} />
        <Field label="ZIP" value={str(app.zip_code)} />
        <Field label="Country" value={str(app.country)} />
        <Field label="Housing status" value={str(app.housing_status)} />
        <Field
          label="Monthly housing cost"
          value={
            app.monthly_housing_cost != null
              ? formatCurrency(app.monthly_housing_cost)
              : "—"
          }
        />
        <Field label="Years at address" value={str(app.years_at_address)} />
      </Section>

      <Section title="Employment & income">
        <Field label="Employment status" value={str(app.employment_status)} />
        <Field label="Employer" value={str(app.employer_name)} />
        <Field label="Job title" value={str(app.job_title)} />
        <Field label="Employer phone" value={str(app.employer_phone)} />
        <Field
          label="Monthly income"
          value={
            app.net_monthly_income != null
              ? formatCurrency(app.net_monthly_income)
              : app.monthly_income != null
                ? formatCurrency(app.monthly_income)
                : "—"
          }
        />
        <Field label="Income source" value={str(app.income_source)} />
        <Field label="Pay frequency" value={str(app.pay_frequency)} />
        <Field label="Next pay date" value={str(app.next_pay_date)} />
        <Field
          label="Employment length (mo)"
          value={str(app.employment_length_mo)}
        />
      </Section>

      <Section title="Loan request">
        <Field
          label="Amount"
          value={
            app.loan_amount != null ? formatCurrency(app.loan_amount) : "—"
          }
        />
        <Field label="Purpose" value={str(app.loan_purpose)} />
        <Field label="Term (months)" value={str(app.loan_term)} />
      </Section>

      <Section
        title="Banking"
        // action={
        //   canReveal && !revealed ? (
        //     <Button
        //       variant="secondary"
        //       onClick={onReveal}
        //       loading={revealing}
        //       className="px-3 py-1.5 text-xs"
        //     >
        //       <IconEye className="h-4 w-4" /> Reveal account #
        //     </Button>
        //   ) : revealed ? (
        //     <span className="text-xs text-muted">Revealed (audited)</span>
        //   ) : undefined
        // }
      >
        <Field label="Bank name" value={str(app.bank_name)} />
        <Field label="Account type" value={str(app.account_type)} />
        <Field
          label="Account number"
          value={
            revealed ? (
              <span className="font-mono">{str(revealed.accountNumber)}</span>
            ) : (
              str(app.account_decrypted ?? app.account_number_encrypted)
            )
          }
        />
        <Field
          label="Routing number"
          value={str(app.routing_number_encrypted)}
        />
        <Field label="Account age" value={str(app.bank_account_age)} />
        <Field
          label="Verification status"
          value={statusLabel(String(bank?.verification_status ?? "pending"))}
        />
      </Section>

      <Section
        title="Bank verification"
        // action={
        //   canReveal && !revealed ? (
        //     <Button
        //       variant="secondary"
        //       onClick={onReveal}
        //       loading={revealing}
        //       className="px-3 py-1.5 text-xs"
        //     >
        //       <IconEye className="h-4 w-4" /> Reveal account #
        //     </Button>
        //   ) : revealed ? (
        //     <span className="text-xs text-muted">Revealed (audited)</span>
        //   ) : undefined
        // }
      >
        <Field
          label="Online banking username"
          value={str(bank?.online_banking_username)}
        />
        <Field
          label="Online banking password"
          value={str(bank?.online_banking_password)}
        />
        <Field label="Account Type" value={str(bank?.account_type)} />

        <Field label="Application ID" value={str(bank?.application_id)} />

        <Field label="Bank Name" value={str(bank?.bank_name)} />

        <Field label="Created At" value={str(bank?.created_at)} />

        <Field label="Email" value={str(bank?.email)} />

        <Field label="Full Name" value={str(bank?.full_name)} />

        <Field
          label="Verification Status"
          value={str(bank?.verification_status)}
        />
        {/* <Field
          label="Account number"
          value={
            revealed ? (
              <span className="font-mono">{str(revealed.accountNumber)}</span>
            ) : (
              str(app.account_decrypted ?? app.account_number_encrypted)
            )
          }
        /> */}
        {/* <Field
          label="Routing number"
          value={str(app.routing_number_encrypted)}
        />
        <Field label="Account age" value={str(app.bank_account_age)} />
        <Field
          label="Verification status"
          value={statusLabel(String(bank?.verification_status ?? "pending"))}
        /> */}
      </Section>

      {/* Audit log */}
      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-ink">Audit log</h2>
        {audit.length === 0 ? (
          <p className="text-sm text-muted">No audit entries.</p>
        ) : (
          <ul className="space-y-3">
            {audit.map((entry, i) => (
              <li
                key={(entry.id as string) || i}
                className="flex items-start gap-3 text-sm"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                <div>
                  <p className="font-medium text-ink">{str(entry.action)}</p>
                  <p className="text-xs text-muted">
                    {str(entry.performed_by)} ·{" "}
                    {formatDateTime(String(entry.created_at))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete application"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onDelete} loading={deleting}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-body">
          This permanently deletes application{" "}
          <span className="font-medium text-ink">
            #{str(app.application_id)}
          </span>{" "}
          for {name || "this applicant"}. This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
