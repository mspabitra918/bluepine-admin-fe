"use client";

import { useEffect, useState } from "react";
import {
  AnalyticsResult,
  getAnalytics,
  getStats,
  Stats,
} from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/format";
import { statusLabel } from "@/lib/statuses";
import { Alert, Card, Spinner } from "@/components/ui";
import {
  IconApplications,
  IconCheck,
  IconClock,
  IconDollar,
} from "@/components/Icons";

const RANGES = [
  { key: "1d", label: "24h" },
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
  { key: "90d", label: "90d" },
  { key: "1y", label: "1y" },
];

function StatCard({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

function BarChart({ series }: { series: AnalyticsResult["series"] }) {
  if (!series.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted">
        No activity in this period.
      </div>
    );
  }
  const max = Math.max(1, ...series.map((p) => p.total));
  return (
    <div className="scroll-thin overflow-x-auto">
      <div className="flex h-56 min-w-full items-end gap-1 px-1">
        {series.map((p, i) => {
          const h = Math.round((p.total / max) * 100);
          const fundedH = p.total ? Math.round((p.funded / p.total) * h) : 0;
          return (
            <div
              key={i}
              className="group relative flex flex-1 flex-col justify-end"
              style={{ minWidth: 6 }}
            >
              <div
                className="w-full rounded-t bg-brand-200"
                style={{ height: `${h}%` }}
                title={`${p.bucket}: ${p.total} apps, ${p.funded} funded`}
              >
                <div
                  className="w-full rounded-t bg-brand-600"
                  style={{ height: `${fundedH}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState("30d");
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([getStats(), getAnalytics(range)])
      .then(([s, a]) => {
        if (!active) return;
        setStats(s.stats);
        setAnalytics(a.analytics);
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Dashboard</h1>
          <p className="text-sm text-muted">
            Overview of loan applications and activity.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                range === r.key
                  ? "bg-brand-600 text-white"
                  : "text-body hover:bg-wash"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <div className="flex h-64 items-center justify-center text-brand-600">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        stats && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total applications"
                value={formatNumber(stats.total)}
                sub={`${formatNumber(analytics?.current.total ?? 0)} in selected range`}
                icon={<IconApplications className="h-5 w-5 text-brand-600" />}
                tone="bg-brand-50"
              />
              <StatCard
                label="Funded"
                value={formatNumber(stats.funded)}
                sub={`${formatCurrency(analytics?.current.funded_amount ?? 0)} funded in range`}
                icon={<IconCheck className="h-5 w-5 text-emerald-600" />}
                tone="bg-emerald-50"
              />
              <StatCard
                label="Awaiting verification"
                value={formatNumber(stats.bank_verification_pending)}
                sub="Pending bank verification"
                icon={<IconClock className="h-5 w-5 text-amber-600" />}
                tone="bg-amber-50"
              />
              <StatCard
                label="Total loan volume"
                value={formatCurrency(stats.totalLoanAmount)}
                sub={`Avg ${formatCurrency(stats.averageLoanAmount)}`}
                icon={<IconDollar className="h-5 w-5 text-brand-600" />}
                tone="bg-brand-50"
              />
            </div>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">
                  Applications over time
                </h2>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
                    Funded
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-brand-200" />
                    Total
                  </span>
                </div>
              </div>
              {analytics && <BarChart series={analytics.series} />}
            </Card>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Card className="p-5">
                <h2 className="mb-3 text-base font-semibold text-ink">
                  Status breakdown
                </h2>
                <ul className="space-y-2">
                  {(analytics?.statusBreakdown ?? []).length === 0 && (
                    <li className="text-sm text-muted">No data.</li>
                  )}
                  {analytics?.statusBreakdown.map((s) => (
                    <li
                      key={s.status}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-body">{statusLabel(s.status)}</span>
                      <span className="font-medium text-ink">
                        {formatNumber(s.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 text-base font-semibold text-ink">
                  Top states
                </h2>
                <ul className="space-y-2">
                  {(analytics?.topStates ?? []).length === 0 && (
                    <li className="text-sm text-muted">No data.</li>
                  )}
                  {analytics?.topStates.slice(0, 6).map((s) => (
                    <li
                      key={s.state}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-body">{s.state || "—"}</span>
                      <span className="font-medium text-ink">
                        {formatNumber(s.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 text-base font-semibold text-ink">
                  Loan purposes
                </h2>
                <ul className="space-y-2">
                  {(analytics?.purposes ?? []).length === 0 && (
                    <li className="text-sm text-muted">No data.</li>
                  )}
                  {analytics?.purposes.slice(0, 6).map((s) => (
                    <li
                      key={s.purpose}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="truncate text-body">
                        {s.purpose || "—"}
                      </span>
                      <span className="ml-2 font-medium text-ink">
                        {formatNumber(s.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </>
        )
      )}
    </div>
  );
}
