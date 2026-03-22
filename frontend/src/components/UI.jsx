// ─── Shared UI Components ─────────────────────────────────────────────────────

import React from "react";

// ── Stat Card ──────────────────────────────────────────────────────────────────
export function StatCard({ label, value, icon, color = "indigo", delta, loading }) {
  const colorMap = {
    indigo: { bg: "bg-indigo-500/10", border: "border-indigo-500/20", text: "text-indigo-400", ring: "ring-indigo-500/30" },
    red:    { bg: "bg-red-500/10",    border: "border-red-500/20",    text: "text-red-400",    ring: "ring-red-500/30" },
    green:  { bg: "bg-green-500/10",  border: "border-green-500/20",  text: "text-green-400",  ring: "ring-green-500/30" },
    amber:  { bg: "bg-amber-500/10",  border: "border-amber-500/20",  text: "text-amber-400",  ring: "ring-amber-500/30" },
    violet: { bg: "bg-violet-500/10", border: "border-violet-500/20", text: "text-violet-400", ring: "ring-violet-500/30" },
  };
  const c = colorMap[color] || colorMap.indigo;

  return (
    <div className={`relative bg-gray-900/60 border ${c.border} rounded-2xl p-6 overflow-hidden group hover:scale-[1.01] transition-transform duration-200`}>
      <div className={`absolute top-0 right-0 w-32 h-32 ${c.bg} rounded-full -translate-y-8 translate-x-8 blur-2xl`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          {loading ? (
            <div className="mt-2 h-9 w-20 bg-gray-800 rounded-lg animate-pulse" />
          ) : (
            <p className={`mt-1 text-4xl font-bold ${c.text} tabular-nums`}>{value ?? "—"}</p>
          )}
          {delta !== undefined && !loading && (
            <p className="mt-1 text-xs text-gray-500">{delta}</p>
          )}
        </div>
        <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${c.bg} ring-1 ${c.ring}`}>
          <span className={`text-xl ${c.text}`}>{icon}</span>
        </div>
      </div>
    </div>
  );
}

// ── Risk Badge ────────────────────────────────────────────────────────────────
export function RiskBadge({ level }) {
  const map = {
    low:      "bg-green-500/15 text-green-400 border-green-500/30",
    medium:   "bg-amber-500/15 text-amber-400 border-amber-500/30",
    high:     "bg-red-500/15 text-red-400 border-red-500/30",
    critical: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${map[level] || "bg-gray-500/15 text-gray-400 border-gray-500/30"}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {level?.toUpperCase() || "—"}
    </span>
  );
}

// ── Attack Type Badge ─────────────────────────────────────────────────────────
export function AttackTypeBadge({ type }) {
  const map = {
    safe:           "bg-green-500/10 text-green-400",
    sql_injection:  "bg-orange-500/10 text-orange-400",
    xss:            "bg-pink-500/10 text-pink-400",
    unknown_attack: "bg-gray-500/10 text-gray-400",
  };
  const labels = {
    safe: "Safe",
    sql_injection: "SQL Injection",
    xss: "XSS",
    unknown_attack: "Unknown",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${map[type] || "bg-gray-500/10 text-gray-400"}`}>
      {labels[type] || type}
    </span>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
export function StatusBadge({ isAttack }) {
  return isAttack ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
      BLOCKED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-500/10 text-green-400 border border-green-500/20">
      <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
      ALLOWED
    </span>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ size = "md" }) {
  const s = { sm: "w-4 h-4", md: "w-8 h-8", lg: "w-12 h-12" }[size];
  return (
    <svg className={`animate-spin ${s} text-indigo-500`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

// ── Toast Notification ────────────────────────────────────────────────────────
export function Toast({ toasts, removeToast }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const color = {
          success: "border-green-500/40 bg-green-500/10 text-green-300",
          error:   "border-red-500/40 bg-red-500/10 text-red-300",
          warning: "border-amber-500/40 bg-amber-500/10 text-amber-300",
          info:    "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
        }[t.type] || "border-gray-500/40 bg-gray-800 text-gray-300";

        return (
          <div key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm shadow-xl text-sm font-medium max-w-sm animate-in slide-in-from-right ${color}`}
          >
            {t.type === "success" && "✅"}
            {t.type === "error" && "❌"}
            {t.type === "warning" && "⚠️"}
            {t.type === "info" && "ℹ️"}
            <span className="flex-1">{t.message}</span>
            <button className="opacity-60 hover:opacity-100 text-xs pointer-events-auto"
              onClick={() => removeToast(t.id)}>✕</button>
          </div>
        );
      })}
    </div>
  );
}
