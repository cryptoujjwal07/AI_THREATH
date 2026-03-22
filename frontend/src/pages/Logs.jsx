import React, { useState, useEffect, useCallback } from "react";
import { logsAPI } from "../api";
import { RiskBadge, AttackTypeBadge, StatusBadge, Spinner } from "../components/UI";

const PAGE_SIZE = 15;

export default function Logs({ addToast }) {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: "", attackType: "", riskLevel: "", isAttack: "", from: "", to: "",
  });
  const [expandedId, setExpandedId] = useState(null);

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE };
      Object.entries(filters).forEach(([k, v]) => { if (v !== "") params[k] = v; });
      const res = await logsAPI.getAll(params);
      setLogs(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      addToast?.("Failed to load logs", "error");
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  useEffect(() => { fetchLogs(1); }, [fetchLogs]);

  const deleteLog = async (id) => {
    if (!window.confirm("Delete this log entry?")) return;
    try {
      await logsAPI.delete(id);
      addToast?.("Log deleted", "success");
      fetchLogs(pagination.page);
    } catch {
      addToast?.("Failed to delete log", "error");
    }
  };

  const handleFilterChange = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const clearFilters = () => setFilters({ search: "", attackType: "", riskLevel: "", isAttack: "", from: "", to: "" });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Request Logs</h1>
          <p className="text-gray-500 text-sm mt-0.5">{pagination.total.toLocaleString()} total entries</p>
        </div>
        <button onClick={() => fetchLogs(pagination.page)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-gray-300 text-sm transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <input type="text" placeholder="🔍 Search IP / URL..."
            value={filters.search}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="col-span-2 md:col-span-1 bg-gray-800/60 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 transition" />

          <select value={filters.attackType} onChange={(e) => handleFilterChange("attackType", e.target.value)}
            className="bg-gray-800/60 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition">
            <option value="">All Types</option>
            <option value="sql_injection">SQL Injection</option>
            <option value="xss">XSS</option>
            <option value="safe">Safe</option>
            <option value="unknown_attack">Unknown</option>
          </select>

          <select value={filters.riskLevel} onChange={(e) => handleFilterChange("riskLevel", e.target.value)}
            className="bg-gray-800/60 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition">
            <option value="">All Risks</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <select value={filters.isAttack} onChange={(e) => handleFilterChange("isAttack", e.target.value)}
            className="bg-gray-800/60 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition">
            <option value="">All Status</option>
            <option value="true">Attacks Only</option>
            <option value="false">Safe Only</option>
          </select>

          <input type="datetime-local" placeholder="From"
            value={filters.from} onChange={(e) => handleFilterChange("from", e.target.value)}
            className="bg-gray-800/60 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition" />

          <button onClick={clearFilters}
            className="px-3 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-gray-400 hover:text-white text-sm transition">
            Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center"><Spinner /></div>
        ) : logs.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-gray-600">
            <span className="text-4xl mb-3">📭</span>
            <p className="text-sm">No logs match your filters</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900/40">
                    {["#", "IP", "Method", "URL", "Type", "Risk Score", "Status", "Confidence", "Time", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-gray-500 font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/40">
                  {logs.map((log, idx) => (
                    <React.Fragment key={log._id}>
                      <tr
                        onClick={() => setExpandedId(expandedId === log._id ? null : log._id)}
                        className={`cursor-pointer hover:bg-gray-800/30 transition ${log.isAttack ? "bg-red-500/[0.03]" : ""}`}>
                        <td className="px-4 py-3 text-gray-600">
                          {(pagination.page - 1) * PAGE_SIZE + idx + 1}
                        </td>
                        <td className="px-4 py-3 font-mono text-gray-300">{log.ip}</td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                            {log.method}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 max-w-[220px] truncate font-mono">{log.url}</td>
                        <td className="px-4 py-3"><AttackTypeBadge type={log.attackType} /></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-800 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full transition-all"
                                style={{
                                  width: `${log.riskScore}%`,
                                  background: log.riskScore > 80 ? "#7c3aed" : log.riskScore > 60 ? "#ef4444" : log.riskScore > 40 ? "#f59e0b" : "#22c55e"
                                }} />
                            </div>
                            <span className="text-gray-400 tabular-nums">{log.riskScore?.toFixed(0)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge isAttack={log.isAttack} /></td>
                        <td className="px-4 py-3 text-gray-400 tabular-nums">
                          {(log.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={(e) => { e.stopPropagation(); deleteLog(log._id); }}
                            className="text-gray-700 hover:text-red-400 transition p-1 rounded">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Detail Row */}
                      {expandedId === log._id && (
                        <tr className="bg-gray-900/60">
                          <td colSpan={10} className="px-6 py-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                              <div>
                                <p className="text-gray-500 mb-1">User Agent</p>
                                <p className="text-gray-300 font-mono truncate max-w-[200px]">{log.userAgent || "—"}</p>
                              </div>
                              <div>
                                <p className="text-gray-500 mb-1">Action</p>
                                <p className="text-gray-300">{log.action?.toUpperCase()}</p>
                              </div>
                              <div>
                                <p className="text-gray-500 mb-1">Risk Level</p>
                                <RiskBadge level={log.riskLevel} />
                              </div>
                              <div>
                                <p className="text-gray-500 mb-1">Alert Sent</p>
                                <p className={log.alertSent ? "text-green-400" : "text-gray-600"}>
                                  {log.alertSent ? "Yes ✉️" : "No"}
                                </p>
                              </div>
                              {log.body && (
                                <div className="col-span-2 md:col-span-4">
                                  <p className="text-gray-500 mb-1">Request Body</p>
                                  <pre className="text-gray-300 font-mono bg-gray-800/60 rounded-lg p-3 text-xs overflow-x-auto whitespace-pre-wrap break-all">
                                    {log.body}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-gray-800">
              <p className="text-gray-500 text-xs">
                Showing {((pagination.page - 1) * PAGE_SIZE) + 1}–{Math.min(pagination.page * PAGE_SIZE, pagination.total)} of {pagination.total}
              </p>
              <div className="flex gap-2">
                <button onClick={() => fetchLogs(pagination.page - 1)} disabled={pagination.page <= 1}
                  className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 text-xs disabled:opacity-30 hover:bg-gray-700 transition">
                  ← Prev
                </button>
                <span className="px-3 py-1.5 text-gray-400 text-xs">
                  {pagination.page} / {pagination.pages}
                </span>
                <button onClick={() => fetchLogs(pagination.page + 1)} disabled={pagination.page >= pagination.pages}
                  className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 text-xs disabled:opacity-30 hover:bg-gray-700 transition">
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
