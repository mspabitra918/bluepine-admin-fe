"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminUser,
  deleteUser,
  listUsers,
  setUserActive,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, initials } from "@/lib/format";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Spinner,
} from "@/components/ui";
import { IconSearch, IconTrash, IconUsers } from "@/components/Icons";

const ROLES = ["admin", "reviewer", "viewer"];

export default function UsersPage() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listUsers({
      search: search.trim() || undefined,
      role: role || undefined,
      limit: 100,
    })
      .then((res) => setUsers(res.users))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, role]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function toggleActive(u: AdminUser) {
    setBusyId(u.id);
    setError(null);
    setNotice(null);
    try {
      await setUserActive(u.id, !u.is_active);
      setNotice(
        `${u.name} ${u.is_active ? "deactivated" : "activated"}.`,
      );
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteUser(toDelete.id);
      setNotice(`${toDelete.name} deleted.`);
      setToDelete(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Admin Users</h1>
        <p className="text-sm text-muted">
          Manage portal access and roles.
        </p>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={<IconSearch className="h-4 w-4" />}
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r} className="capitalize">
                {r}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex h-56 items-center justify-center text-brand-600">
            <Spinner className="h-7 w-7" />
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<IconUsers className="h-8 w-8" />}
            title="No users found"
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-wash text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Last login</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => {
                  const isMe = u.id === me?.id;
                  return (
                    <tr key={u.id} className="hover:bg-wash">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                            {initials(u.name)}
                          </div>
                          <div>
                            <p className="font-medium text-ink">
                              {u.name}
                              {isMe && (
                                <span className="ml-2 text-xs text-muted">
                                  (you)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize text-body">{u.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        {u.is_active ? (
                          <Badge tone="success">Active</Badge>
                        ) : (
                          <Badge tone="danger">Inactive</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-body">
                        {formatDate(u.last_login)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            className="px-3 py-1.5 text-xs"
                            loading={busyId === u.id}
                            disabled={isMe}
                            onClick={() => toggleActive(u)}
                          >
                            {u.is_active ? "Deactivate" : "Activate"}
                          </Button>
                          <Button
                            variant="ghost"
                            className="px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                            disabled={isMe}
                            onClick={() => setToDelete(u)}
                            title={
                              isMe
                                ? "You cannot delete your own account"
                                : "Delete user"
                            }
                          >
                            <IconTrash className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete admin user"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-body">
          Permanently delete{" "}
          <span className="font-medium text-ink">{toDelete?.name}</span> (
          {toDelete?.email})? They will lose portal access immediately. To only
          suspend access, use Deactivate instead.
        </p>
      </Modal>
    </div>
  );
}
