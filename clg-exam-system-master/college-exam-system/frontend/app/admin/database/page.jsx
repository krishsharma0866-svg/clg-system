"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { dbViewerAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";

// ─── Colour helper for table badge ───────────────────────────────────────────
const TABLE_COLORS = [
  "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300",
  "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
];
const tableColor = (i) => TABLE_COLORS[i % TABLE_COLORS.length];

// ─── Tiny badge ──────────────────────────────────────────────────────────────
function Badge({ children, color = "gray" }) {
  const map = {
    gray: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    green:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    yellow:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
    red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    purple:
      "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[color] || map.gray}`}
    >
      {children}
    </span>
  );
}

// ─── Stat card ───────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, gradient }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 text-white ${gradient}`}
    >
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-6 w-16 h-16 rounded-full bg-white/10" />
      <div className="relative">
        <div className="text-3xl mb-1">{icon}</div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm font-medium opacity-90">{label}</div>
        {sub && <div className="text-xs opacity-70 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

// ─── SQL syntax highlighter (simple) ─────────────────────────────────────────
function SqlBlock({ sql }) {
  if (!sql) return null;

  const highlighted = sql
    .replace(
      /\b(CREATE|TABLE|PRIMARY|KEY|FOREIGN|REFERENCES|NOT|NULL|DEFAULT|UNIQUE|CHECK|ON|DELETE|CASCADE|INTEGER|TEXT|REAL|DATE|DATETIME|AUTOINCREMENT|INDEX|ON)\b/g,
      '<span class="text-blue-400 font-semibold">$1</span>',
    )
    .replace(
      /\b(BETWEEN|AND|IN|OR)\b/g,
      '<span class="text-purple-400">$1</span>',
    )
    .replace(/'([^']*)'/g, "<span class=\"text-emerald-400\">'$1'</span>")
    .replace(/(\d+)/g, '<span class="text-orange-400">$1</span>')
    .replace(/--.*/g, '<span class="text-gray-500 italic">$&</span>');

  return (
    <pre
      className="bg-gray-950 text-gray-200 text-xs rounded-xl p-4 overflow-auto max-h-96 leading-relaxed font-mono border border-gray-800"
      dangerouslySetInnerHTML={{ __html: highlighted }}
    />
  );
}

// ─── Copy button ─────────────────────────────────────────────────────────────
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-200 transition-colors"
    >
      {copied ? (
        <>
          <svg
            className="w-3.5 h-3.5 text-emerald-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          Copied!
        </>
      ) : (
        <>
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
          Copy SQL
        </>
      )}
    </button>
  );
}

// ─── Tab button ───────────────────────────────────────────────────────────────
function TabBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
        active
          ? "bg-blue-600 text-white shadow-md"
          : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
      }`}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function DatabaseViewerPage() {
  const router = useRouter();

  // ── State ──────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("overview"); // overview | tables | data | schema | sql
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Overview / Stats
  const [stats, setStats] = useState(null);

  // Table list
  const [tables, setTables] = useState([]);
  const [tableSearch, setTableSearch] = useState("");

  // Selected table
  const [selectedTable, setSelectedTable] = useState(null);
  const [schemaData, setSchemaData] = useState(null);

  // Live data
  const [tableData, setTableData] = useState(null);
  const [dataPage, setDataPage] = useState(1);
  const [dataLoading, setDataLoading] = useState(false);
  const [orderBy, setOrderBy] = useState("");
  const [orderDir, setOrderDir] = useState("ASC");

  // SQL Dump
  const [sqlDump, setSqlDump] = useState(null);
  const [sqlLoading, setSqlLoading] = useState(false);
  const [sqlFilter, setSqlFilter] = useState("");

  // Search
  const [searchTable, setSearchTable] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCol, setSearchCol] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, router)) return;
    loadInitialData();
  }, []);

  // ── Initial load ───────────────────────────────────────────────────────────
  async function loadInitialData() {
    setLoading(true);
    setError("");
    try {
      const [statsRes, tablesRes] = await Promise.all([
        dbViewerAPI.getStats(),
        dbViewerAPI.getTables(),
      ]);
      if (statsRes.data.status === "success") setStats(statsRes.data.data);
      if (tablesRes.data.status === "success")
        setTables(tablesRes.data.data.tables);
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "Failed to connect to the database API. Make sure the PHP backend is running on port 8000.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ── Select a table ─────────────────────────────────────────────────────────
  const selectTable = useCallback(async (tableName, goToTab = "data") => {
    setSelectedTable(tableName);
    setDataPage(1);
    setOrderBy("");
    setOrderDir("ASC");
    setActiveTab(goToTab);

    try {
      const schemaRes = await dbViewerAPI.getSchema(tableName);
      if (schemaRes.data.status === "success")
        setSchemaData(schemaRes.data.data);
    } catch (_) {}
  }, []);

  // ── Load table data ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedTable || activeTab !== "data") return;
    loadTableData(dataPage, orderBy, orderDir);
  }, [selectedTable, dataPage, orderBy, orderDir, activeTab]);

  async function loadTableData(page, ob, od) {
    setDataLoading(true);
    try {
      const res = await dbViewerAPI.getTableData(
        selectedTable,
        page,
        20,
        ob,
        od,
      );
      if (res.data.status === "success") setTableData(res.data.data);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load table data");
    } finally {
      setDataLoading(false);
    }
  }

  // ── Sort column ────────────────────────────────────────────────────────────
  function handleSort(col) {
    if (orderBy === col) {
      setOrderDir((d) => (d === "ASC" ? "DESC" : "ASC"));
    } else {
      setOrderBy(col);
      setOrderDir("ASC");
    }
    setDataPage(1);
  }

  // ── Load SQL dump ──────────────────────────────────────────────────────────
  async function loadSqlDump() {
    if (sqlDump) {
      setActiveTab("sql");
      return;
    }
    setSqlLoading(true);
    setActiveTab("sql");
    try {
      const res = await dbViewerAPI.getSqlDump();
      if (res.data.status === "success") setSqlDump(res.data.data);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load SQL dump");
    } finally {
      setSqlLoading(false);
    }
  }

  // ── Search ─────────────────────────────────────────────────────────────────
  async function runSearch(e) {
    e.preventDefault();
    if (!searchTable || !searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchResults(null);
    try {
      const res = await dbViewerAPI.search(
        searchTable,
        searchQuery.trim(),
        searchCol,
        30,
      );
      if (res.data.status === "success") setSearchResults(res.data.data);
    } catch (er) {
      setError(er.response?.data?.message || "Search failed");
    } finally {
      setSearchLoading(false);
    }
  }

  // ── Filtered table list ────────────────────────────────────────────────────
  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(tableSearch.toLowerCase()),
  );

  // ── Role colour ────────────────────────────────────────────────────────────
  function roleColor(role) {
    const m = {
      ADMIN: "red",
      HOD: "purple",
      FACULTY: "blue",
      STUDENT: "green",
      EXAMINER: "yellow",
    };
    return m[role] || "gray";
  }

  // ── Cell renderer ──────────────────────────────────────────────────────────
  function renderCell(col, val) {
    if (val === null || val === undefined) {
      return (
        <span className="text-gray-400 dark:text-gray-600 italic text-xs">
          NULL
        </span>
      );
    }
    const upper = col.toUpperCase();
    if (upper === "ROLE") return <Badge color={roleColor(val)}>{val}</Badge>;
    if (upper === "IS_ACTIVE")
      return (
        <Badge color={val === 1 || val === "1" ? "green" : "red"}>
          {val === 1 || val === "1" ? "Active" : "Inactive"}
        </Badge>
      );
    if (upper === "PASS_FAIL")
      return <Badge color={val === "PASS" ? "green" : "red"}>{val}</Badge>;
    if (upper === "STATUS")
      return (
        <Badge
          color={val === "ONGOING" || val === "PUBLISHED" ? "green" : "gray"}
        >
          {val}
        </Badge>
      );
    if (typeof val === "string" && val.startsWith("••")) {
      return (
        <span className="text-gray-400 dark:text-gray-600 font-mono text-xs tracking-widest">
          ••••••••
        </span>
      );
    }
    const str = String(val);
    if (str.length > 60) {
      return (
        <span title={str}>
          {str.slice(0, 60)}
          <span className="text-gray-400">…</span>
        </span>
      );
    }
    return str;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-14 h-14 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          Connecting to database…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <span className="text-4xl">🗄️</span> Database Viewer
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            Live SQLite database explorer — read-only, admin access only
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadInitialData}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Refresh
          </button>
          <button
            onClick={loadSqlDump}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
              />
            </svg>
            SQL Dump
          </button>
        </div>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
          <svg
            className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
          <div>
            <p className="font-medium text-red-700 dark:text-red-400 text-sm">
              Connection Error
            </p>
            <p className="text-red-600 dark:text-red-500 text-xs mt-0.5">
              {error}
            </p>
            <p className="text-red-500 dark:text-red-600 text-xs mt-1">
              Make sure PHP backend is running:{" "}
              <code className="bg-red-100 dark:bg-red-900/40 px-1 rounded">
                php -S localhost:8000
              </code>{" "}
              inside the{" "}
              <code className="bg-red-100 dark:bg-red-900/40 px-1 rounded">
                backend/
              </code>{" "}
              folder.
            </p>
          </div>
          <button
            onClick={() => setError("")}
            className="ml-auto text-red-400 hover:text-red-600"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      )}

      {/* ── Stat cards ── */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            icon="📋"
            label="Tables"
            value={stats.overview.total_tables}
            gradient="bg-gradient-to-br from-blue-500 to-blue-700"
          />
          <StatCard
            icon="📝"
            label="Total Rows"
            value={stats.overview.total_rows.toLocaleString()}
            gradient="bg-gradient-to-br from-purple-500 to-purple-700"
          />
          <StatCard
            icon="🔗"
            label="Indexes"
            value={stats.overview.total_indexes}
            gradient="bg-gradient-to-br from-indigo-500 to-indigo-700"
          />
          <StatCard
            icon="💾"
            label="DB Size"
            value={stats.overview.db_size_human}
            gradient="bg-gradient-to-br from-emerald-500 to-emerald-700"
          />
          <StatCard
            icon="👥"
            label="New Users 7d"
            value={stats.overview.recent_users_7d}
            gradient="bg-gradient-to-br from-orange-500 to-orange-700"
          />
          <StatCard
            icon="🔑"
            label="Sessions"
            value={stats.overview.active_sessions}
            gradient="bg-gradient-to-br from-pink-500 to-pink-700"
          />
        </div>
      )}

      {/* ── Main tabs ── */}
      <div className="flex gap-2 flex-wrap bg-gray-50 dark:bg-gray-900 rounded-xl p-2 border border-gray-200 dark:border-gray-700">
        <TabBtn
          active={activeTab === "overview"}
          onClick={() => setActiveTab("overview")}
        >
          📊 Overview
        </TabBtn>
        <TabBtn
          active={activeTab === "tables"}
          onClick={() => setActiveTab("tables")}
        >
          📋 Tables
        </TabBtn>
        <TabBtn
          active={activeTab === "data"}
          onClick={() => setActiveTab("data")}
        >
          📄 Live Data
        </TabBtn>
        <TabBtn
          active={activeTab === "schema"}
          onClick={() => setActiveTab("schema")}
        >
          🏗️ Schema
        </TabBtn>
        <TabBtn active={activeTab === "sql"} onClick={loadSqlDump}>
          💻 SQL Dump
        </TabBtn>
        <TabBtn
          active={activeTab === "search"}
          onClick={() => setActiveTab("search")}
        >
          🔍 Search
        </TabBtn>
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: OVERVIEW                                                      */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "overview" && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Table sizes */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                All Tables — Row Counts
              </h2>
              <span className="text-xs text-gray-400">
                {stats.table_stats.length} tables
              </span>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-800 max-h-[480px] overflow-y-auto">
              {stats.table_stats
                .sort((a, b) => b.row_count - a.row_count)
                .map((t, i) => {
                  const max =
                    stats.table_stats.reduce(
                      (m, x) => Math.max(m, x.row_count),
                      0,
                    ) || 1;
                  const pct = Math.round((t.row_count / max) * 100);
                  return (
                    <button
                      key={t.table}
                      onClick={() => selectTable(t.table, "data")}
                      className="w-full flex items-center gap-4 px-6 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors text-left group"
                    >
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-bold ${tableColor(i)}`}
                      >
                        {t.table.slice(0, 2)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-800 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                            {t.table}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 flex-shrink-0">
                            {t.row_count} rows · {t.column_count} cols
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1.5">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-1.5 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <svg
                        className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-blue-500 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Role distribution */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  User Roles
                </h2>
              </div>
              <div className="p-6 space-y-3">
                {stats.role_stats.map((r) => (
                  <div key={r.role} className="flex items-center gap-3">
                    <Badge color={roleColor(r.role)}>{r.role}</Badge>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-400 to-purple-500 h-2 rounded-full"
                        style={{
                          width: `${Math.round((r.count / stats.role_stats.reduce((s, x) => s + x.count, 0)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400 w-6 text-right">
                      {r.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* DB Info */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Database Info
                </h2>
              </div>
              <div className="p-6 space-y-2 text-sm">
                {[
                  ["Engine", "SQLite 3"],
                  ["File", "exam_system.db"],
                  ["Size", stats.overview.db_size_human],
                  ["Tables", stats.overview.total_tables],
                  ["Indexes", stats.overview.total_indexes],
                  ["Total Rows", stats.overview.total_rows.toLocaleString()],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800 last:border-0"
                  >
                    <span className="text-gray-500 dark:text-gray-400">
                      {k}
                    </span>
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: TABLES                                                        */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "tables" && (
        <div className="space-y-4">
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="Filter tables…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTables.map((t, i) => (
              <div
                key={t.name}
                className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow group"
              >
                {/* Card header */}
                <div
                  className={`px-5 py-4 flex items-center gap-3 ${tableColor(i)} bg-opacity-20 border-b border-gray-100 dark:border-gray-800`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${tableColor(i)}`}
                  >
                    {t.name.slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                      {t.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t.row_count} rows · {t.column_count} columns
                    </p>
                  </div>
                </div>

                {/* Columns preview */}
                <div className="px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    {t.columns.slice(0, 6).map((c) => (
                      <span
                        key={c.name}
                        className={`text-xs px-1.5 py-0.5 rounded font-mono ${
                          c.primary_key
                            ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                        title={`${c.name}: ${c.type}${c.not_null ? " NOT NULL" : ""}${c.primary_key ? " PK" : ""}`}
                      >
                        {c.primary_key && "🔑 "}
                        {c.name}
                      </span>
                    ))}
                    {t.columns.length > 6 && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-400">
                        +{t.columns.length - 6} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-5 pb-4 flex gap-2">
                  <button
                    onClick={() => selectTable(t.name, "data")}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 transition-colors"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 10h18M3 14h18M3 6h18M3 18h18"
                      />
                    </svg>
                    View Data
                  </button>
                  <button
                    onClick={() => selectTable(t.name, "schema")}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/20 dark:hover:bg-purple-900/40 text-purple-600 dark:text-purple-400 transition-colors"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                      />
                    </svg>
                    Schema
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredTables.length === 0 && (
            <div className="text-center py-16 text-gray-400 dark:text-gray-600">
              <div className="text-4xl mb-2">🔍</div>
              <p>No tables match "{tableSearch}"</p>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: LIVE DATA                                                     */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "data" && (
        <div className="space-y-4">
          {/* Table selector */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Table:
            </label>
            <select
              value={selectedTable || ""}
              onChange={(e) => {
                setDataPage(1);
                selectTable(e.target.value, "data");
              }}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">— select a table —</option>
              {tables.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name} ({t.row_count} rows)
                </option>
              ))}
            </select>

            {tableData && (
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-auto">
                Showing {tableData.rows.length} of{" "}
                {tableData.pagination.total_rows.toLocaleString()} rows (page{" "}
                {tableData.pagination.page}/{tableData.pagination.total_pages})
              </span>
            )}
          </div>

          {!selectedTable && (
            <div className="text-center py-20 text-gray-400 dark:text-gray-600">
              <div className="text-5xl mb-3">📋</div>
              <p className="text-lg font-medium">
                Select a table to view its data
              </p>
              <p className="text-sm mt-1">
                Or click "View Data" on any table in the Tables tab
              </p>
            </div>
          )}

          {selectedTable && dataLoading && (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {selectedTable && tableData && !dataLoading && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              {/* Table header bar */}
              <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/50">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-800 dark:text-gray-200 font-mono text-sm">
                    {selectedTable}
                  </span>
                  <Badge color="blue">
                    {tableData.pagination.total_rows} rows
                  </Badge>
                  <Badge color="gray">{tableData.columns.length} columns</Badge>
                </div>
                <div className="text-xs text-gray-400">
                  Sensitive columns are masked for security
                </div>
              </div>

              {/* Data table */}
              {tableData.rows.length === 0 ? (
                <div className="text-center py-12 text-gray-400 dark:text-gray-600">
                  <div className="text-3xl mb-2">📭</div>
                  <p>This table is empty</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800">
                        {tableData.columns.map((col) => (
                          <th
                            key={col}
                            onClick={() => handleSort(col)}
                            className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 select-none whitespace-nowrap border-b border-gray-100 dark:border-gray-700"
                          >
                            <span className="flex items-center gap-1">
                              {col}
                              {orderBy === col ? (
                                <span className="text-blue-500">
                                  {orderDir === "ASC" ? "▲" : "▼"}
                                </span>
                              ) : (
                                <span className="text-gray-300 dark:text-gray-600">
                                  ⇅
                                </span>
                              )}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {tableData.rows.map((row, ri) => (
                        <tr
                          key={ri}
                          className="hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
                        >
                          {tableData.columns.map((col) => (
                            <td
                              key={col}
                              className="px-4 py-2.5 text-gray-800 dark:text-gray-200 whitespace-nowrap text-xs font-mono"
                            >
                              {renderCell(col, row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {tableData.pagination.total_pages > 1 && (
                <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <button
                    onClick={() => setDataPage((p) => Math.max(1, p - 1))}
                    disabled={!tableData.pagination.has_prev}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 transition-colors"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from(
                      { length: Math.min(7, tableData.pagination.total_pages) },
                      (_, ii) => {
                        const pg = ii + 1;
                        return (
                          <button
                            key={pg}
                            onClick={() => setDataPage(pg)}
                            className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                              pg === dataPage
                                ? "bg-blue-600 text-white"
                                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                            }`}
                          >
                            {pg}
                          </button>
                        );
                      },
                    )}
                    {tableData.pagination.total_pages > 7 && (
                      <span className="text-gray-400 text-xs px-2">
                        … {tableData.pagination.total_pages}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setDataPage((p) => p + 1)}
                    disabled={!tableData.pagination.has_next}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 transition-colors"
                  >
                    Next
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: SCHEMA                                                        */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "schema" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Table:
            </label>
            <select
              value={selectedTable || ""}
              onChange={(e) => selectTable(e.target.value, "schema")}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">— select a table —</option>
              {tables.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {!selectedTable && (
            <div className="text-center py-20 text-gray-400 dark:text-gray-600">
              <div className="text-5xl mb-3">🏗️</div>
              <p className="text-lg font-medium">
                Select a table to view its schema
              </p>
            </div>
          )}

          {selectedTable && schemaData && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Columns */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-800 dark:text-white">
                    Columns ({schemaData.columns.length})
                  </h3>
                  <Badge color="blue">{schemaData.row_count} rows</Badge>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800">
                        {[
                          "#",
                          "Column",
                          "Type",
                          "Not Null",
                          "Default",
                          "PK",
                        ].map((h) => (
                          <th
                            key={h}
                            className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide border-b border-gray-100 dark:border-gray-700"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {schemaData.columns.map((col) => (
                        <tr
                          key={col.name}
                          className={
                            col.primary_key
                              ? "bg-yellow-50/50 dark:bg-yellow-900/10"
                              : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          }
                        >
                          <td className="px-3 py-2 text-gray-400">{col.cid}</td>
                          <td className="px-3 py-2 font-mono font-medium text-gray-800 dark:text-gray-200">
                            {col.primary_key && (
                              <span className="mr-1">🔑</span>
                            )}
                            {col.name}
                          </td>
                          <td className="px-3 py-2 font-mono text-blue-600 dark:text-blue-400">
                            {col.type || "—"}
                          </td>
                          <td className="px-3 py-2">
                            {col.not_null ? (
                              <Badge color="red">YES</Badge>
                            ) : (
                              <Badge color="gray">NO</Badge>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-gray-500 dark:text-gray-400 max-w-[100px] truncate">
                            {col.default ?? (
                              <span className="text-gray-300 dark:text-gray-600">
                                —
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {col.primary_key ? (
                              <Badge color="yellow">PK</Badge>
                            ) : (
                              ""
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right side: FK + Indexes + SQL */}
              <div className="space-y-4">
                {/* Foreign Keys */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                    <h3 className="font-semibold text-gray-800 dark:text-white">
                      Foreign Keys ({schemaData.foreign_keys.length})
                    </h3>
                  </div>
                  <div className="p-4">
                    {schemaData.foreign_keys.length === 0 ? (
                      <p className="text-gray-400 dark:text-gray-600 text-xs text-center py-2">
                        No foreign keys
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {schemaData.foreign_keys.map((fk, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 text-xs bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 font-mono"
                          >
                            <span className="text-orange-500 font-bold">
                              {fk.from}
                            </span>
                            <svg
                              className="w-3 h-3 text-gray-400"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13 7l5 5m0 0l-5 5m5-5H6"
                              />
                            </svg>
                            <span className="text-blue-500">{fk.table}</span>
                            <span className="text-gray-400">({fk.to})</span>
                            {fk.on_delete !== "NO ACTION" && (
                              <Badge color="red">
                                ON DELETE {fk.on_delete}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Indexes */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                    <h3 className="font-semibold text-gray-800 dark:text-white">
                      Indexes ({schemaData.indexes.length})
                    </h3>
                  </div>
                  <div className="p-4">
                    {schemaData.indexes.length === 0 ? (
                      <p className="text-gray-400 dark:text-gray-600 text-xs text-center py-2">
                        No indexes
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {schemaData.indexes.map((idx, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span className="text-gray-400 font-mono">
                              {idx.name}
                            </span>
                            {idx.unique && <Badge color="purple">UNIQUE</Badge>}
                            <span className="text-blue-500 font-mono">
                              [{idx.columns.join(", ")}]
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* CREATE SQL */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-800 dark:text-white">
                      CREATE Statement
                    </h3>
                    <CopyButton text={schemaData.create_sql} />
                  </div>
                  <div className="p-4">
                    <SqlBlock sql={schemaData.create_sql} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: SQL DUMP                                                      */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "sql" && (
        <div className="space-y-4">
          {sqlLoading && (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {sqlDump && !sqlLoading && (
            <>
              {/* Top bar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <svg
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    type="text"
                    value={sqlFilter}
                    onChange={(e) => setSqlFilter(e.target.value)}
                    placeholder="Filter tables…"
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <CopyButton text={sqlDump.raw_sql} />
                <button
                  onClick={() => {
                    const blob = new Blob([sqlDump.raw_sql], {
                      type: "text/sql",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "exam_system_schema.sql";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Download .sql
                </button>
                <span className="text-xs text-gray-400">
                  {sqlDump.total} tables
                </span>
              </div>

              {/* Per-table SQL blocks */}
              <div className="space-y-4">
                {sqlDump.tables
                  .filter((t) =>
                    t.table.toLowerCase().includes(sqlFilter.toLowerCase()),
                  )
                  .map((t, i) => (
                    <div
                      key={t.table}
                      className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
                    >
                      <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-bold ${tableColor(i)}`}
                        >
                          {t.table.slice(0, 2)}
                        </span>
                        <span className="font-semibold font-mono text-gray-800 dark:text-gray-200">
                          {t.table}
                        </span>
                        <Badge color="blue">{t.row_count} rows</Badge>
                        <Badge color="gray">{t.columns.length} columns</Badge>
                        <div className="ml-auto">
                          <CopyButton text={t.create_sql + ";"} />
                        </div>
                      </div>

                      {/* Column list */}
                      <div className="px-5 py-3 border-b border-gray-50 dark:border-gray-800">
                        <div className="flex flex-wrap gap-1.5">
                          {t.columns.map((col) => (
                            <span
                              key={col.name}
                              className={`text-xs px-2 py-0.5 rounded font-mono ${
                                col.primary_key
                                  ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300"
                                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                              }`}
                              title={`${col.type}${col.not_null ? " NOT NULL" : ""}`}
                            >
                              {col.primary_key && "🔑 "}
                              {col.name}
                              <span className="text-gray-400 dark:text-gray-600 ml-1 not-italic">
                                {col.type}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* SQL block */}
                      <div className="p-5">
                        <SqlBlock sql={t.create_sql} />
                      </div>
                    </div>
                  ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* TAB: SEARCH                                                        */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab === "search" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              🔍 Search Database
            </h2>
            <form
              onSubmit={runSearch}
              className="flex flex-wrap gap-3 items-end"
            >
              <div className="flex-1 min-w-[160px]">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Table *
                </label>
                <select
                  value={searchTable}
                  onChange={(e) => {
                    setSearchTable(e.target.value);
                    setSearchCol("");
                  }}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">— choose table —</option>
                  {tables.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 min-w-[140px]">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Column (optional)
                </label>
                <select
                  value={searchCol}
                  onChange={(e) => setSearchCol(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">All columns</option>
                  {searchTable &&
                    (tables.find((t) => t.name === searchTable)?.columns || [])
                      .filter(
                        (c) =>
                          !["PASSWORD_HASH", "TOKEN_HASH"].includes(c.name),
                      )
                      .map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                </select>
              </div>

              <div className="flex-[2] min-w-[200px]">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Search query *
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. admin, CSE, 2022…"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={searchLoading}
                className="flex items-center gap-2 px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors disabled:opacity-60"
              >
                {searchLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                )}
                Search
              </button>
            </form>
          </div>

          {/* Search results */}
          {searchResults && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
                <span className="font-semibold text-gray-800 dark:text-white">
                  Results
                </span>
                <Badge color="blue">
                  {searchResults.total_matches} matches
                </Badge>
                <span className="text-xs text-gray-400">
                  Showing {searchResults.showing} · Table: {searchResults.table}{" "}
                  · Column: {searchResults.column}
                </span>
              </div>

              {searchResults.rows.length === 0 ? (
                <div className="text-center py-12 text-gray-400 dark:text-gray-600">
                  <div className="text-3xl mb-2">🔍</div>
                  <p>No results found for "{searchResults.query}"</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800">
                        {searchResults.columns.map((col) => (
                          <th
                            key={col}
                            className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide border-b border-gray-100 dark:border-gray-700 whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {searchResults.rows.map((row, ri) => (
                        <tr
                          key={ri}
                          className="hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
                        >
                          {searchResults.columns.map((col) => (
                            <td
                              key={col}
                              className="px-4 py-2.5 text-gray-800 dark:text-gray-200 whitespace-nowrap font-mono"
                            >
                              {renderCell(col, row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {!searchResults && !searchLoading && (
            <div className="text-center py-12 text-gray-400 dark:text-gray-600">
              <div className="text-5xl mb-3">🔎</div>
              <p className="text-base font-medium">
                Enter a query above to search any table
              </p>
              <p className="text-sm mt-1">
                Supports partial matches — searches all non-sensitive columns
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
