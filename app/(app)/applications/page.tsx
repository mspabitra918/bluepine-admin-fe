"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApplicationListItem,
  downloadBlob,
  listApplications,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { APPLICATION_STATUSES, statusLabel } from "@/lib/statuses";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  Spinner,
  StatusBadge,
} from "@/components/ui";
import {
  IconApplications,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconSearch,
} from "@/components/Icons";

export default function ApplicationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const canExport = user?.role === "admin" || user?.role === "reviewer";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [allDates, setAllDates] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const hasRange = !!dateFrom || !!dateTo;
  const rangeInvalid = !!dateFrom && !!dateTo && dateFrom > dateTo;
  const [page, setPage] = useState(1);
  const limit = 20;

  const [data, setData] = useState<ApplicationListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(() => {
    if (rangeInvalid) {
      setLoading(false);
      setError("“From” date must be on or before the “To” date.");
      return;
    }
    setLoading(true);
    setError(null);
    listApplications({
      search: search.trim() || undefined,
      status: status || undefined,
      all: !hasRange && allDates ? "1" : undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      limit,
    })
      .then((res) => {
        setData(res.applications);
        setTotal(res.total);
        setTotalPages(res.totalPages || 1);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, status, allDates, dateFrom, dateTo, hasRange, rangeInvalid, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [search, status, allDates, dateFrom, dateTo]);

  async function onExport() {
    setExporting(true);
    try {
      await downloadBlob("/admin/export-applications", "applications.csv");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Applications</h1>
          <p className="text-sm text-muted">
            {total.toLocaleString()} total application
            {total === 1 ? "" : "s"}
          </p>
        </div>
        {canExport && (
          <Button variant="secondary" onClick={onExport} loading={exporting}>
            <IconDownload className="h-4 w-4" /> Export CSV
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={<IconSearch className="h-4 w-4" />}
              placeholder="Search name, email, phone, ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <label
            className={`flex items-center gap-2 whitespace-nowrap text-sm text-body ${hasRange ? "opacity-50" : ""}`}
            title={hasRange ? "A date range is active" : undefined}
          >
            <input
              type="checkbox"
              checked={allDates && !hasRange}
              disabled={hasRange}
              onChange={(e) => setAllDates(e.target.checked)}
              className="h-4 w-4 rounded border-line text-brand-600 focus:ring-brand-500"
            />
            All dates
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-body">
          <span className="text-muted">Submitted</span>
          <label className="flex items-center gap-2">
            From
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </label>
          <label className="flex items-center gap-2">
            To
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </label>
          {hasRange && (
            <Button
              variant="secondary"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
            >
              Clear dates
            </Button>
          )}
          <span className="text-xs text-muted">Pacific time, inclusive</span>
        </div>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-brand-600">
            <Spinner className="h-7 w-7" />
          </div>
        ) : data.length === 0 ? (
          <EmptyState
            icon={<IconApplications className="h-8 w-8" />}
            title="No applications found"
            description="Try adjusting your search or filters."
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-wash text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">Applicant</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((app) => (
                  <tr
                    key={app.application_id}
                    onClick={() =>
                      router.push(`/applications/${app.application_id}`)
                    }
                    className="cursor-pointer transition-colors hover:bg-wash"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {app.first_name} {app.last_name}
                      </p>
                      <p className="text-xs text-muted">{app.email}</p>
                      <p className="text-xs text-muted">#{app.application_id}</p>
                    </td>
                    <td className="px-4 py-3 text-body">
                      {[app.city, app.state].filter(Boolean).join(", ") || "—"}
                      {app.country && app.country !== "US" && (
                        <span className="ml-1 text-xs text-muted">
                          {app.country}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink">
                      {formatCurrency(app.loan_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-body">
                      {formatDateTime(app.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && data.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
            <span className="text-muted">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-1">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5"
              >
                <IconChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5"
              >
                <IconChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
