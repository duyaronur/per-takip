"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, AlertCircle, Search, Shield } from "lucide-react";
import { formatDateTime, cn } from "@/lib/utils";

interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  actor: { full_name: string; username: string } | null;
  actor_ip: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  created_at: string;
}

const ENTITY_TYPE_OPTIONS = ["user", "task", "session", "auth"];
const ACTION_COLORS: Record<string, string> = {
  "user.created": "badge-info",
  "user.updated": "badge-info",
  "user.deactivated": "badge-warning",
  "user.activated": "badge-success",
  "user.password_reset": "badge-warning",
  "task.created": "badge-success",
  "task.updated": "badge-ghost",
  "task.deleted": "badge-error",
  "task.submitted": "badge-info",
  "task.approved": "badge-success",
  "task.rejected": "badge-error",
  "auth.login": "badge-ghost",
  "auth.logout": "badge-ghost",
  "auth.password_changed": "badge-warning",
};

function getActionBadge(action: string) {
  return ACTION_COLORS[action] || "badge-ghost";
}

export function AuditLogsClient() {
  const [entityType, setEntityType] = useState("");
  const [actionSearch, setActionSearch] = useState("");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const pageSize = 25;

  const params = new URLSearchParams();
  if (entityType) params.set("entity_type", entityType);
  if (actionSearch) params.set("action", actionSearch);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const { data, isLoading } = useQuery<{ data: AuditLog[]; total: number }>({
    queryKey: ["audit-logs", entityType, actionSearch, page],
    queryFn: async () => {
      const res = await fetch(`/api/audit-logs?${params.toString()}`);
      if (!res.ok) throw new Error("Kayıtlar yüklenemedi");
      return res.json();
    },
  });

  const logs = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  return (
    <>
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-base-content/40" />
          <input
            type="text"
            placeholder="Aksiyon ara (task.created, auth.login...)"
            value={actionSearch}
            onChange={(e) => { setActionSearch(e.target.value); setPage(1); }}
            className="grow bg-transparent outline-none text-sm"
          />
        </div>
        <select
          className="select select-bordered select-sm"
          value={entityType}
          onChange={(e) => { setEntityType(e.target.value); setPage(1); }}
        >
          <option value="">Tüm Tipler</option>
          {ENTITY_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="card bg-base-100 border border-base-300">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-base-content/40">
              <Shield className="w-8 h-8" />
              <p>Kayıt bulunamadı</p>
            </div>
          ) : (
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Aksiyon</th>
                  <th>Kullanıcı</th>
                  <th>Kaynak ID</th>
                  <th>IP</th>
                  <th>Detay</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <>
                    <tr key={log.id} className="hover cursor-pointer" onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                      <td className="text-xs text-base-content/60">{formatDateTime(log.created_at)}</td>
                      <td><span className={cn("badge badge-sm", getActionBadge(log.action))}>{log.action}</span></td>
                      <td className="text-sm">
                        {log.actor ? (
                          <>
                            <p className="font-medium">{log.actor.full_name}</p>
                            <p className="text-xs text-base-content/40">@{log.actor.username}</p>
                          </>
                        ) : <span className="text-base-content/30">—</span>}
                      </td>
                      <td className="font-mono text-xs text-base-content/50">{log.entity_id ? log.entity_id.substring(0, 8) + "..." : "—"}</td>
                      <td className="font-mono text-xs text-base-content/50">{log.actor_ip || "—"}</td>
                      <td className="text-xs text-base-content/40">
                        {(log.old_values || log.new_values) ? "▼ genişlet" : "—"}
                      </td>
                    </tr>
                    {expandedId === log.id && (log.old_values || log.new_values) && (
                      <tr key={`${log.id}-detail`}>
                        <td colSpan={6} className="bg-base-200 p-4">
                          <div className="grid grid-cols-2 gap-4">
                            {log.old_values && (
                              <div>
                                <p className="text-xs font-semibold text-base-content/60 mb-1">Önceki</p>
                                <pre className="text-xs bg-base-300 rounded p-2 overflow-x-auto">
                                  {JSON.stringify(log.old_values, null, 2)}
                                </pre>
                              </div>
                            )}
                            {log.new_values && (
                              <div>
                                <p className="text-xs font-semibold text-base-content/60 mb-1">Sonraki</p>
                                <pre className="text-xs bg-base-300 rounded p-2 overflow-x-auto">
                                  {JSON.stringify(log.new_values, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-base-300">
            <span className="text-sm text-base-content/60">
              Toplam {total} kayıt — Sayfa {page}/{totalPages}
            </span>
            <div className="join">
              <button className="join-item btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>«</button>
              <button className="join-item btn btn-sm btn-active">{page}</button>
              <button className="join-item btn btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>»</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
