"use client";

import { useCallback, useEffect, useState } from "react";
import { ContactMessage, listMessages } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Spinner,
} from "@/components/ui";
import {
  IconChevronLeft,
  IconChevronRight,
  IconMessages,
  IconSearch,
} from "@/components/Icons";

export default function MessagesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listMessages({ search: search.trim() || undefined, page, limit: 20 })
      .then((res) => {
        setMessages(res.messages);
        setTotal(res.total);
        setTotalPages(res.totalPages || 1);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Messages</h1>
        <p className="text-sm text-muted">
          {total.toLocaleString()} contact-form message
          {total === 1 ? "" : "s"}
        </p>
      </div>

      <Card className="p-4">
        <Input
          icon={<IconSearch className="h-4 w-4" />}
          placeholder="Search name, email, subject…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex h-56 items-center justify-center text-brand-600">
            <Spinner className="h-7 w-7" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={<IconMessages className="h-8 w-8" />}
            title="No messages"
          />
        ) : (
          <ul className="divide-y divide-line">
            {messages.map((m) => {
              const open = openId === m.id;
              return (
                <li key={m.id}>
                  <button
                    onClick={() => setOpenId(open ? null : m.id)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-wash"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">
                          {m.subject || "(no subject)"}
                        </span>
                        {!m.is_read && <Badge tone="brand">New</Badge>}
                        {m.replied_at && (
                          <Badge tone="success">Replied</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted">
                        {m.name} · {m.email}
                      </p>
                      {open && (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-body">
                          {m.message}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-muted">
                      {formatDateTime(m.created_at)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && messages.length > 0 && (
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
