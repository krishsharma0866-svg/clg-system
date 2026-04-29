"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { attendanceAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";

/* ─── helpers ─────────────────────────────────────────────────────────── */
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getStatus(pct) {
  if (pct >= 75)
    return {
      label: "Safe",
      color: "text-green-700",
      bg: "bg-green-100",
      border: "border-green-200",
      bar: "bg-green-500",
    };
  if (pct >= 60)
    return {
      label: "Low",
      color: "text-yellow-700",
      bg: "bg-yellow-100",
      border: "border-yellow-200",
      bar: "bg-yellow-500",
    };
  return {
    label: "Critical",
    color: "text-red-700",
    bg: "bg-red-100",
    border: "border-red-200",
    bar: "bg-red-500",
  };
}

function pctColor(pct) {
  if (pct >= 75) return "text-green-600";
  if (pct >= 60) return "text-yellow-600";
  return "text-red-600";
}

function calcOverall(records) {
  if (!records.length)
    return { percentage: 0, present: 0, absent: 0, total: 0 };
  const present = records.filter((r) => r.status === "P").length;
  const absent = records.filter((r) => r.status === "A").length;
  return {
    percentage: Math.round((present / records.length) * 100),
    present,
    absent,
    total: records.length,
  };
}

function calcSubject(records) {
  if (!records.length)
    return { percentage: 0, present: 0, absent: 0, total: 0 };
  const present = records.filter((r) => r.status === "P").length;
  const absent = records.filter((r) => r.status === "A").length;
  return {
    percentage: Math.round((present / records.length) * 100),
    present,
    absent,
    total: records.length,
  };
}

/* ─── mini circular chart ─────────────────────────────────────────────── */
function CircleProgress({ pct, size = 88 }) {
  const radius = (size - 10) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = (pct / 100) * circ;
  const color = pct >= 75 ? "#16a34a" : pct >= 60 ? "#ca8a04" : "#dc2626";

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="#e5e7eb"
        strokeWidth={8}
        fill="none"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={8}
        fill="none"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.6s ease" }}
      />
    </svg>
  );
}

/* ─── Calendar month view ─────────────────────────────────────────────── */
function CalendarMonth({ year, month, dayMap }) {
  // dayMap: { 'YYYY-MM-DD': 'P'|'A'|'L'|... }
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const pad = (n) => String(n).padStart(2, "0");

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((d) => (
          <div
            key={d}
            className="text-center text-[10px] font-semibold text-gray-400 py-1"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} />;
          const key = `${year}-${pad(month + 1)}-${pad(day)}`;
          const stat = dayMap[key];
          let bg = "bg-gray-100 text-gray-400";
          if (stat === "P") bg = "bg-green-500 text-white font-bold";
          else if (stat === "A") bg = "bg-red-400 text-white font-bold";
          else if (stat === "L") bg = "bg-yellow-400 text-white font-bold";

          return (
            <div
              key={key}
              title={
                stat
                  ? `${key}: ${stat === "P" ? "Present" : stat === "A" ? "Absent" : "Late"}`
                  : key
              }
              className={`aspect-square flex items-center justify-center rounded-lg text-xs ${bg} select-none`}
            >
              {stat ? stat : <span className="text-gray-300">{day}</span>}
            </div>
          );
        })}
      </div>
      {/* Legend */}
      <div className="flex gap-3 mt-3 flex-wrap">
        {[
          { color: "bg-green-500", label: "Present (P)" },
          { color: "bg-red-400", label: "Absent (A)" },
          { color: "bg-yellow-400", label: "Late (L)" },
          { color: "bg-gray-100", label: "No class" },
        ].map((l) => (
          <span
            key={l.label}
            className="flex items-center gap-1.5 text-xs text-gray-500"
          >
            <span className={`w-3 h-3 rounded ${l.color}`} />
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function StudentAttendancePage() {
  const router = useRouter();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview"); // overview | calendar
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [filterSubject, setFilterSubject] = useState("all");

  useEffect(() => {
    if (!requireRole([ROLES.STUDENT], router)) return;
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await attendanceAPI.getAll();
      if (res.data?.status === "success") {
        setRecords(res.data.data || []);
      } else {
        setError(res.data?.message || "Failed to load attendance.");
      }
    } catch (err) {
      console.error("Attendance error:", err);
      setError("Could not load attendance. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ── derived data ── */
  const subjects = useMemo(
    () =>
      [...new Set(records.map((r) => r.subject_name).filter(Boolean))].sort(),
    [records],
  );

  const overall = useMemo(() => calcOverall(records), [records]);

  const subjectStats = useMemo(
    () =>
      subjects
        .map((sub) => {
          const recs = records.filter((r) => r.subject_name === sub);
          return { subject: sub, ...calcSubject(recs) };
        })
        .sort((a, b) => a.percentage - b.percentage),
    [records, subjects],
  );

  /* day map for calendar — filtered by subject if selected */
  const filteredForCal = useMemo(
    () =>
      filterSubject === "all"
        ? records
        : records.filter((r) => r.subject_name === filterSubject),
    [records, filterSubject],
  );

  const dayMap = useMemo(() => {
    const m = {};
    filteredForCal.forEach((r) => {
      if (!r.attendance_date) return;
      const key = r.attendance_date.split("T")[0];
      // priority: A > L > P
      if (!m[key] || r.status === "A") m[key] = r.status;
    });
    return m;
  }, [filteredForCal]);

  /* classes needed to reach 75% */
  const classesNeeded = useMemo(() => {
    if (overall.percentage >= 75) return 0;
    // (present + x) / (total + x) >= 0.75  =>  x >= (0.75*total - present) / 0.25
    const x = Math.ceil((0.75 * overall.total - overall.present) / 0.25);
    return Math.max(0, x);
  }, [overall]);

  /* ── calendar nav ── */
  const prevMonth = () => {
    setCalMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };
  const nextMonth = () => {
    setCalMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3">
        <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">Loading attendance…</p>
      </div>
    );
  }

  const overallStatus = getStatus(overall.percentage);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* ── Header ── */}
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          My Attendance
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Track your class presence and subject-wise breakdown
        </p>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <span>⚠️</span> {error}
          <button
            onClick={loadAttendance}
            className="ml-auto underline text-red-600"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Warning banner ── */}
      {overall.percentage < 75 && records.length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-r-xl px-5 py-4 space-y-1">
          <p className="font-bold text-red-700 flex items-center gap-2">
            <span className="text-lg">⚠️</span>
            Attendance Below Minimum Requirement!
          </p>
          <p className="text-red-600 text-sm">
            Your overall attendance is <strong>{overall.percentage}%</strong>,
            which is below the required <strong>75%</strong>. You need to attend
            at least <strong>{classesNeeded}</strong> more consecutive class
            {classesNeeded !== 1 ? "es" : ""} to reach 75%.
          </p>
          <p className="text-red-500 text-xs mt-1">
            ⚡ You may be barred from examinations. Please contact your faculty
            immediately.
          </p>
        </div>
      )}

      {/* ── Overall card ── */}
      <div
        className={`bg-white rounded-2xl border shadow-sm p-6 flex flex-col sm:flex-row items-center gap-6 ${
          overall.percentage >= 75 ? "border-green-200" : "border-red-200"
        }`}
      >
        {/* Circle */}
        <div className="relative flex-shrink-0">
          <CircleProgress pct={overall.percentage} size={100} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              className={`text-xl font-extrabold ${pctColor(overall.percentage)}`}
            >
              {overall.percentage}%
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex-1 space-y-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Overall Attendance
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${overallStatus.bg} ${overallStatus.color} ${overallStatus.border}`}
            >
              {overallStatus.label}
            </span>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            {[
              {
                label: "Present",
                value: overall.present,
                color: "text-green-600",
              },
              { label: "Absent", value: overall.absent, color: "text-red-600" },
              { label: "Total", value: overall.total, color: "text-gray-700" },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-xs text-gray-400 uppercase tracking-wide">
                  {s.label}
                </p>
                <p className={`text-2xl font-extrabold ${s.color}`}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all duration-700 ${overallStatus.bar}`}
              style={{ width: `${Math.min(overall.percentage, 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-400">Minimum required: 75%</p>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 border-b border-gray-200">
        {[
          { key: "overview", label: "📊 Subject Overview" },
          { key: "calendar", label: "📅 Calendar View" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors focus:outline-none ${
              activeTab === t.key
                ? "border-blue-600 text-blue-700 bg-blue-50"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════
          OVERVIEW TAB
      ════════════════════════════════════════ */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Subject grid */}
          {subjects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 flex flex-col items-center gap-3">
              <span className="text-5xl">📚</span>
              <p className="text-gray-700 font-semibold">
                No attendance records yet
              </p>
              <p className="text-gray-400 text-sm">
                Records will appear once your faculty marks attendance.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjectStats.map((sub) => {
                const st = getStatus(sub.percentage);
                return (
                  <div
                    key={sub.subject}
                    className={`bg-white rounded-2xl border shadow-sm p-5 space-y-3 ${sub.percentage < 75 ? "border-red-100" : "border-gray-100"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 text-sm leading-snug flex-1">
                        {sub.subject}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border flex-shrink-0 ${st.bg} ${st.color} ${st.border}`}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div className="flex items-end gap-3">
                      <p
                        className={`text-4xl font-extrabold leading-none ${pctColor(sub.percentage)}`}
                      >
                        {sub.percentage}%
                      </p>
                      <div className="text-xs text-gray-500 leading-relaxed pb-0.5">
                        <span className="text-green-600 font-semibold">
                          {sub.present} P
                        </span>
                        {" / "}
                        <span className="text-red-500 font-semibold">
                          {sub.absent} A
                        </span>
                        {" / "}
                        <span className="font-medium">{sub.total} total</span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full ${st.bar} transition-all duration-700`}
                        style={{ width: `${Math.min(sub.percentage, 100)}%` }}
                      />
                    </div>

                    {/* 75% marker line */}
                    {sub.percentage < 75 && (
                      <p className="text-xs text-red-500">
                        Need{" "}
                        {Math.ceil((0.75 * sub.total - sub.present) / 0.25)}{" "}
                        more classes to reach 75%
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Detailed table */}
          {subjects.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/60">
                <h2 className="text-base font-bold text-gray-800">
                  Subject-wise Summary Table
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50/80">
                    <tr>
                      {[
                        "Subject",
                        "Present",
                        "Absent",
                        "Total Classes",
                        "Attendance %",
                        "Status",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {subjectStats.map((sub) => {
                      const st = getStatus(sub.percentage);
                      return (
                        <tr
                          key={sub.subject}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                            {sub.subject}
                          </td>
                          <td className="px-5 py-4 text-sm font-bold text-green-600">
                            {sub.present}
                          </td>
                          <td className="px-5 py-4 text-sm font-bold text-red-500">
                            {sub.absent}
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-700 font-medium">
                            {sub.total}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`text-sm font-extrabold ${pctColor(sub.percentage)}`}
                            >
                              {sub.percentage}%
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${st.bg} ${st.color} ${st.border}`}
                            >
                              {st.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════
          CALENDAR TAB
      ════════════════════════════════════════ */}
      {activeTab === "calendar" && (
        <div className="space-y-5">
          {/* Subject filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-sm font-medium text-gray-600 shrink-0">
              Filter by subject:
            </label>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300 max-w-xs"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="text-xs text-gray-400">
              (Calendar shows most critical status per day)
            </span>
          </div>

          {/* Calendar card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            {/* Month nav */}
            <div className="flex items-center justify-between mb-5">
              <button
                onClick={prevMonth}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors"
              >
                <svg
                  className="w-5 h-5"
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
              </button>

              <h3 className="text-lg font-bold text-gray-900">
                {MONTH_NAMES[calMonth.month]} {calMonth.year}
              </h3>

              <button
                onClick={nextMonth}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors"
              >
                <svg
                  className="w-5 h-5"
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

            <CalendarMonth
              year={calMonth.year}
              month={calMonth.month}
              dayMap={dayMap}
            />

            {/* Monthly stats */}
            {(() => {
              const pad = (n) => String(n).padStart(2, "0");
              const prefix = `${calMonth.year}-${pad(calMonth.month + 1)}`;
              const monthRecs = filteredForCal.filter((r) =>
                r.attendance_date?.startsWith(prefix),
              );
              const mPresent = monthRecs.filter((r) => r.status === "P").length;
              const mAbsent = monthRecs.filter((r) => r.status === "A").length;
              const mTotal = monthRecs.length;
              const mPct =
                mTotal > 0 ? Math.round((mPresent / mTotal) * 100) : null;
              if (!mTotal)
                return (
                  <p className="text-center text-gray-400 text-sm mt-4">
                    No records for this month.
                  </p>
                );
              return (
                <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-4 text-sm">
                  <span className="text-green-600 font-semibold">
                    ✓ {mPresent} Present
                  </span>
                  <span className="text-red-500 font-semibold">
                    ✗ {mAbsent} Absent
                  </span>
                  <span className="text-gray-600 font-medium">
                    Total: {mTotal} classes
                  </span>
                  {mPct !== null && (
                    <span className={`font-extrabold ${pctColor(mPct)}`}>
                      {mPct}% this month
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
