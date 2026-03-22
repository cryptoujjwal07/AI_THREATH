import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { logsAPI, attackAPI } from "../api";
import { StatCard, RiskBadge, AttackTypeBadge, StatusBadge, Spinner } from "../components/UI";

// ── Custom Tooltip for charts ─────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 shadow-xl text-xs">
      <p className="text-gray-400 mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-300">{p.name}:</span>
          <span className="text-white font-bold">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

const PIE_COLORS = {
  safe: "#22c55e",
  sql_injection: "#f97316",
  xss: "#ec4899",
  path_traversal: "#38bdf8",
  command_injection: "#8b5cf6",
  unknown_attack: "#6b7280",
};
const RISK_COLORS = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444", critical: "#7c3aed" };

export default function Dashboard({ addToast, socket }) {
  const [stats, setStats] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(null);
  const [liveAlerts, setLiveAlerts] = useState([]);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, timelineRes, logsRes] = await Promise.all([
        logsAPI.getStats(),
        logsAPI.getTimeline(24),
        logsAPI.getAll({ limit: 8, page: 1 }),
      ]);
      setStats(statsRes.data.stats);
      setTimeline(timelineRes.data.timeline);
      setRecentLogs(logsRes.data.data);
    } catch (err) {
      addToast?.("Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Real-time socket updates
  useEffect(() => {
    if (!socket) return;
    const handler = (log) => {
      // Refresh stats on every new log
      fetchData();
      // Show live alert for attacks
      if (log.isAttack) {
        const alert = { id: Date.now(), ...log };
        setLiveAlerts((prev) => [alert, ...prev.slice(0, 2)]);
        addToast?.(`🚨 ${log.attackType?.replace("_", " ").toUpperCase()} detected from ${log.ip}`, "warning");
        setTimeout(() => setLiveAlerts((prev) => prev.filter((a) => a.id !== alert.id)), 8000);
      }
    };
    socket.on("new_log", handler);
    return () => socket.off("new_log", handler);
  }, [socket, fetchData, addToast]);

  const simulate = async (type) => {
    setSimulating(type);
    try {
      const res = await attackAPI.simulate(type);
      addToast?.(`Simulation sent: ${type.replace("_", " ")} → ${res.data.result.label}`, "info");
      fetchData();
    } catch (err) {
      addToast?.(err.response?.data?.error || "Simulation failed – is ML service running?", "error");
    } finally {
      setSimulating(null);
    }
  };

  // Build pie data from stats
  const pieData = stats?.byType
    ?.filter((t) => t._id)
    .map((t) => ({ name: t._id, value: t.count, color: PIE_COLORS[t._id] })) || [];

  const riskData = stats?.byRisk?.map((r) => ({
    name: r._id?.toUpperCase(),
    value: r.count,
    color: RISK_COLORS[r._id],
  })) || [];

  return (
    <div className="space-y-6">

      {/* ── Live Alerts Banner ────────────────────────────────────────────── */}
      {liveAlerts.map((alert) => (
        <div key={alert.id}
          className="flex items-center gap-4 bg-red-500/10 border border-red-500/30 rounded-xl px-5 py-4 animate-pulse-once">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center shrink-0">
            <span className="text-red-400 text-lg">⚠️</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-red-300 font-semibold text-sm">
              {alert.attackType?.replace("_", " ").toUpperCase()} Detected
            </p>
            <p className="text-red-400/70 text-xs truncate">
              IP: {alert.ip} · URL: {alert.url} · Risk: {alert.riskLevel?.toUpperCase()}
            </p>
          </div>
          <RiskBadge level={alert.riskLevel} />
        </div>
      ))}

      {/* ── Stat Cards ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Requests" value={stats?.total} icon="🌐" color="indigo" loading={loading}
          delta="All time" />
        <StatCard label="Attacks Detected" value={stats?.attacks} icon="🚨" color="red" loading={loading}
          delta={stats ? `${((stats.attacks / Math.max(stats.total, 1)) * 100).toFixed(1)}% of traffic` : ""} />
        <StatCard label="Safe Requests" value={stats?.safe} icon="✅" color="green" loading={loading}
          delta="Allowed through" />
        <StatCard label="ML Service" value={stats?.mlService?.status === "healthy" ? "Online" : "Offline"}
          icon="🤖" color={stats?.mlService?.status === "healthy" ? "green" : "red"} loading={loading}
          delta="FastAPI / Random Forest" />
      </div>

      {/* ── Simulate Attacks Demo ─────────────────────────────────────────── */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-white font-semibold text-base">Attack Simulator</h2>
            <p className="text-gray-500 text-sm">Send demo requests to test the ML detection pipeline</p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span className="text-amber-400 text-xs font-medium">Demo Mode</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { type: "sql_injection", label: "SQL Injection", icon: "💉", color: "orange" },
            { type: "xss", label: "XSS Attack", icon: "📜", color: "pink" },
            { type: "safe", label: "Safe Request", icon: "✅", color: "green" },
            { type: "unknown", label: "Unknown", icon: "❓", color: "gray" },
          ].map(({ type, label, icon, color }) => {
            const colorMap = {
              orange: "border-orange-500/30 hover:bg-orange-500/10 hover:border-orange-500/50 text-orange-400",
              pink:   "border-pink-500/30 hover:bg-pink-500/10 hover:border-pink-500/50 text-pink-400",
              green:  "border-green-500/30 hover:bg-green-500/10 hover:border-green-500/50 text-green-400",
              gray:   "border-gray-500/30 hover:bg-gray-500/10 hover:border-gray-500/50 text-gray-400",
            };
            return (
              <button key={type} onClick={() => simulate(type)} disabled={!!simulating}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border bg-gray-800/40 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${colorMap[color]}`}>
                <span className="text-2xl">{simulating === type ? "⟳" : icon}</span>
                <span className="text-sm font-medium">{label}</span>
                {simulating === type && <Spinner size="sm" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Timeline Chart ────────────────────────────────────────────────── */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
        <h2 className="text-white font-semibold mb-1">Request Timeline (24h)</h2>
        <p className="text-gray-500 text-sm mb-6">Traffic breakdown per hour</p>
        {loading ? (
          <div className="h-48 flex items-center justify-center"><Spinner /></div>
        ) : timeline.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-gray-600 text-sm">
            No data yet — simulate some attacks above!
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={timeline} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="gSafe" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gAttack" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="time" tick={{ fill: "#6b7280", fontSize: 10 }}
                tickFormatter={(v) => v.split("T")[1] || v} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: "#9ca3af" }} />
              <Area type="monotone" dataKey="safe" name="Safe" stroke="#22c55e"
                fill="url(#gSafe)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="attacks" name="Attacks" stroke="#ef4444"
                fill="url(#gAttack)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Pie Charts Row ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Attack Type Distribution */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-1">Attack Types</h2>
          <p className="text-gray-500 text-sm mb-4">Distribution of request classifications</p>
          {loading || pieData.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-gray-600 text-sm">
              {loading ? <Spinner /> : "No data yet"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75}
                  dataKey="value" nameKey="name" paddingAngle={3}>
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n.replace("_", " ")]} />
                <Legend formatter={(v) => v.replace("_", " ")} wrapperStyle={{ fontSize: 12, color: "#9ca3af" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Risk Level Distribution */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-1">Risk Levels</h2>
          <p className="text-gray-500 text-sm mb-4">Attack severity breakdown</p>
          {loading || riskData.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-gray-600 text-sm">
              {loading ? <Spinner /> : "No data yet"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={riskData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 11 }} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]}>
                  {riskData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Top Attacker IPs ─────────────────────────────────────────────── */}
      {stats?.topAttackerIps?.length > 0 && (
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-white font-semibold mb-4">Top Attacker IPs</h2>
          <div className="space-y-2">
            {stats.topAttackerIps.map((item, i) => (
              <div key={i} className="flex items-center gap-4">
                <span className="text-gray-600 text-xs w-4 text-right">{i + 1}</span>
                <span className="font-mono text-sm text-gray-300 flex-1">{item._id}</span>
                <div className="flex-1 max-w-[40%] bg-gray-800 rounded-full h-1.5">
                  <div className="bg-red-500 h-1.5 rounded-full"
                    style={{ width: `${(item.count / stats.topAttackerIps[0].count) * 100}%` }} />
                </div>
                <span className="text-red-400 text-sm font-bold tabular-nums w-8 text-right">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Recent Logs ───────────────────────────────────────────────────── */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <div>
            <h2 className="text-white font-semibold">Recent Requests</h2>
            <p className="text-gray-500 text-xs mt-0.5">Last 8 logged requests</p>
          </div>
          <a href="/logs" className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">View all →</a>
        </div>

        {loading ? (
          <div className="h-32 flex items-center justify-center"><Spinner /></div>
        ) : recentLogs.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-gray-600 text-sm">
            No requests yet — use the simulator above!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-800">
                  {["IP", "Method", "URL", "Type", "Risk", "Status", "Time"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-gray-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                {recentLogs.map((log) => (
                  <tr key={log._id} className={`hover:bg-gray-800/30 transition ${log.isAttack ? "bg-red-500/[0.03]" : ""}`}>
                    <td className="px-4 py-3 font-mono text-gray-400">{log.ip}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                        {log.method}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 max-w-[200px] truncate font-mono">{log.url}</td>
                    <td className="px-4 py-3"><AttackTypeBadge type={log.attackType} /></td>
                    <td className="px-4 py-3"><RiskBadge level={log.riskLevel} /></td>
                    <td className="px-4 py-3"><StatusBadge isAttack={log.isAttack} /></td>
                    <td className="px-4 py-3 text-gray-600">{new Date(log.createdAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
