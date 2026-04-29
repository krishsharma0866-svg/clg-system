"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { resultsAPI, gradesheetAPI, authAPI } from "../../../utils/api";
import { getUserFromStorage, requireRole, ROLES } from "../../../utils/auth";

/* ─── Grade colour map ──────────────────────────────────────────────────── */
const GRADE_COLORS = {
  O: {
    bg: "bg-yellow-50",
    text: "text-yellow-700",
    border: "border-yellow-300",
    dot: "bg-yellow-400",
  },
  "A+": {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-300",
    dot: "bg-green-500",
  },
  A: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-300",
    dot: "bg-blue-500",
  },
  "B+": {
    bg: "bg-teal-50",
    text: "text-teal-700",
    border: "border-teal-300",
    dot: "bg-teal-500",
  },
  B: {
    bg: "bg-cyan-50",
    text: "text-cyan-700",
    border: "border-cyan-300",
    dot: "bg-cyan-500",
  },
  C: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-300",
    dot: "bg-amber-400",
  },
  D: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-300",
    dot: "bg-orange-400",
  },
  F: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-300",
    dot: "bg-red-500",
  },
};

function getGradeStyle(grade) {
  return (
    GRADE_COLORS[grade] || {
      bg: "bg-gray-100",
      text: "text-gray-600",
      border: "border-gray-200",
      dot: "bg-gray-400",
    }
  );
}

function GradeBadge({ grade }) {
  const s = getGradeStyle(grade);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${s.bg} ${s.text} ${s.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {grade || "—"}
    </span>
  );
}

function LoadingSpinner({ message = "Loading…" }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
      <p className="text-gray-400 text-sm">{message}</p>
    </div>
  );
}

function EmptyState({ icon = "📋", title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-3xl">
        {icon}
      </div>
      <p className="text-gray-700 font-semibold text-base">{title}</p>
      {subtitle && <p className="text-gray-400 text-sm mt-1">{subtitle}</p>}
    </div>
  );
}

function SectionCard({ title, children, headerRight, noPad = false }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/60">
        <h2 className="text-base font-bold text-gray-800">{title}</h2>
        {headerRight && <div>{headerRight}</div>}
      </div>
      <div className={noPad ? "" : "p-6"}>{children}</div>
    </div>
  );
}

/* ─── Percentage colour helper ──────────────────────────────────────────── */
function pctColor(pct) {
  const n = parseFloat(pct);
  if (n >= 75) return "text-green-600";
  if (n >= 50) return "text-yellow-600";
  return "text-red-600";
}

function PassFailBadge({ status }) {
  if (!status) return <span className="text-gray-400 text-xs">—</span>;
  const pass = status === "PASS";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
        pass
          ? "bg-green-100 text-green-700 border border-green-200"
          : "bg-red-100 text-red-700 border border-red-200"
      }`}
    >
      {pass ? "✓ PASS" : "✗ FAIL"}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function StudentResultsPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("gradesheet");
  const [semester, setSemester] = useState(1);
  const [filterSem, setFilterSem] = useState("all");

  const [profile, setProfile] = useState(null);
  const [allResults, setAllResults] = useState([]);
  const [gradesheet, setGradesheet] = useState(null);
  const [gradesheetCache, setGradesheetCache] = useState({});

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [error, setError] = useState("");

  /* ── Auth ── */
  useEffect(() => {
    if (!requireRole([ROLES.STUDENT], router)) return;
    initLoad();
  }, []);

  /* ── Initial data load ── */
  const initLoad = async () => {
    setLoadingInit(true);
    setError("");
    try {
      const [meRes, resultsRes] = await Promise.all([
        authAPI.me(),
        resultsAPI.getAll(),
      ]);
      if (meRes.data?.status === "success") {
        const p = meRes.data.data?.profile || meRes.data.data || null;
        setProfile(p);
        if (p?.semester) setSemester(Number(p.semester));
      }
      if (resultsRes.data?.status === "success") {
        setAllResults(resultsRes.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load results:", err);
      setError("Failed to load results. Please try again.");
    } finally {
      setLoadingInit(false);
    }
  };

  /* ── Gradesheet fetch with cache ── */
  useEffect(() => {
    if (!profile) return;
    if (gradesheetCache[semester] !== undefined) {
      setGradesheet(gradesheetCache[semester]);
      return;
    }
    fetchGradesheet(semester);
  }, [semester, profile]);

  const fetchGradesheet = async (sem) => {
    const studentId = profile?.student_id;
    if (!studentId) return;
    setLoadingSheet(true);
    setGradesheet(null);
    try {
      const res = await gradesheetAPI.get(studentId, sem);
      if (res.data?.status === "success") {
        const data = res.data.data || null;
        setGradesheet(data);
        setGradesheetCache((prev) => ({ ...prev, [sem]: data }));
      } else {
        setGradesheet(null);
        setGradesheetCache((prev) => ({ ...prev, [sem]: null }));
      }
    } catch (err) {
      console.error("Gradesheet error:", err);
      setGradesheet(null);
      setGradesheetCache((prev) => ({ ...prev, [sem]: null }));
    } finally {
      setLoadingSheet(false);
    }
  };

  /* ── Helpers ── */
  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const cgpa = profile?.current_cgpa ?? "—";

  /* ── Filtered results for "All Results" tab ── */
  const semesterOptions = [
    ...new Set(allResults.map((r) => r.semester).filter(Boolean)),
  ].sort((a, b) => a - b);
  const filteredResults =
    filterSem === "all"
      ? allResults
      : allResults.filter((r) => String(r.semester) === String(filterSem));

  /* ── Summary stats ── */
  const totalExams = filteredResults.length;
  const passed = filteredResults.filter((r) => r.pass_fail === "PASS").length;
  const failed = filteredResults.filter((r) => r.pass_fail === "FAIL").length;
  const validPct = filteredResults.filter(
    (r) => r.total_marks && r.marks_obtained != null,
  );
  const avgPct = validPct.length
    ? (
        validPct.reduce(
          (s, r) => s + (r.marks_obtained / r.total_marks) * 100,
          0,
        ) / validPct.length
      ).toFixed(1)
    : null;

  const subjects = gradesheet?.subjects || [];
  const sgpa = gradesheet?.sgpa ?? null;

  if (loadingInit) return <LoadingSpinner message="Loading your results…" />;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            My Results
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Academic performance &amp; semester gradesheets
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* CGPA pill */}
          <div className="flex items-center gap-3 bg-gradient-to-br from-blue-600 to-blue-800 text-white px-6 py-3 rounded-2xl shadow-lg">
            <div>
              <p className="text-[10px] font-semibold text-blue-200 uppercase tracking-widest">
                Overall CGPA
              </p>
              <p className="text-3xl font-extrabold leading-none">{cgpa}</p>
            </div>
            <span className="text-4xl leading-none">🎓</span>
          </div>

          {/* Print button */}
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all text-sm font-medium"
            title="Print / Save as PDF"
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
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Print PDF
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <span className="text-base">⚠️</span> {error}
          <button
            onClick={initLoad}
            className="ml-auto underline hover:no-underline text-red-600"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex gap-1 border-b border-gray-200">
        {[
          { key: "gradesheet", label: "📊", text: "Gradesheet" },
          { key: "all", label: "📋", text: "All Results" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors duration-150 focus:outline-none ${
              activeTab === t.key
                ? "border-blue-600 text-blue-700 bg-blue-50"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.label} {t.text}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════
          GRADESHEET TAB
      ════════════════════════════════════════ */}
      {activeTab === "gradesheet" && (
        <div className="space-y-5">
          {/* Semester picker */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
              Select Semester
            </p>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <button
                  key={s}
                  onClick={() => setSemester(s)}
                  className={`w-11 h-11 rounded-xl text-sm font-bold transition-all duration-150 ${
                    semester === s
                      ? "bg-blue-600 text-white shadow-md scale-110"
                      : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Gradesheet card */}
          <SectionCard
            title={`Semester ${semester} — Gradesheet`}
            noPad
            headerRight={
              profile && (
                <p className="text-xs text-gray-500">
                  {profile.enrollment_no} &bull; {profile.branch}
                </p>
              )
            }
          >
            {loadingSheet ? (
              <LoadingSpinner
                message={`Loading Semester ${semester} gradesheet…`}
              />
            ) : subjects.length === 0 ? (
              <EmptyState
                icon="📊"
                title={`No gradesheet for Semester ${semester}`}
                subtitle="Results will appear once your faculty publishes them."
              />
            ) : (
              <>
                {/* SGPA banner */}
                {sgpa !== null && (
                  <div className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center justify-between">
                    <div>
                      <p className="text-xs text-blue-200 uppercase tracking-widest">
                        Semester {semester}
                      </p>
                      <p className="text-sm font-semibold">SGPA</p>
                    </div>
                    <p className="text-4xl font-extrabold">{sgpa}</p>
                  </div>
                )}

                {/* Grade key */}
                <div className="px-6 pt-4 pb-2 flex flex-wrap gap-2">
                  {Object.entries(GRADE_COLORS).map(([g, s]) => (
                    <span
                      key={g}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${s.bg} ${s.text} ${s.border}`}
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50/80">
                      <tr>
                        {[
                          "Subject Code",
                          "Subject Name",
                          "Credits",
                          "Marks Obtained",
                          "Total Marks",
                          "Percentage",
                          "Grade",
                          "Grade Points",
                          "Pass/Fail",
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
                      {subjects.map((sub, idx) => {
                        const pct =
                          sub.marks_obtained != null && sub.total_marks
                            ? (
                                (sub.marks_obtained / sub.total_marks) *
                                100
                              ).toFixed(1)
                            : null;
                        return (
                          <tr
                            key={sub.subject_code || idx}
                            className="hover:bg-blue-50/30 transition-colors"
                          >
                            <td className="px-5 py-4 text-sm font-mono font-semibold text-gray-700 whitespace-nowrap">
                              {sub.subject_code || "—"}
                            </td>
                            <td className="px-5 py-4 text-sm text-gray-900 font-medium max-w-[200px]">
                              {sub.subject_name || "—"}
                            </td>
                            <td className="px-5 py-4 text-sm text-gray-600 text-center">
                              {sub.credits ?? "—"}
                            </td>
                            <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                              {sub.marks_obtained ?? "—"}
                            </td>
                            <td className="px-5 py-4 text-sm text-gray-600">
                              {sub.total_marks ?? "—"}
                            </td>
                            <td className="px-5 py-4 text-sm font-semibold whitespace-nowrap">
                              {pct !== null ? (
                                <span className={pctColor(pct)}>{pct}%</span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <GradeBadge grade={sub.grade} />
                            </td>
                            <td className="px-5 py-4 text-sm font-bold text-gray-700">
                              {sub.grade_points ?? "—"}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <PassFailBadge status={sub.pass_fail} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* SGPA footer */}
                {sgpa !== null && (
                  <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-100 border-t border-blue-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-blue-500 uppercase tracking-wider">
                        Semester Grade Point Average
                      </p>
                      <p className="text-sm font-semibold text-blue-700">
                        Semester {semester}
                      </p>
                    </div>
                    <p className="text-3xl font-extrabold text-blue-700">
                      {sgpa}
                    </p>
                  </div>
                )}
              </>
            )}
          </SectionCard>
        </div>
      )}

      {/* ════════════════════════════════════════
          ALL RESULTS TAB
      ════════════════════════════════════════ */}
      {activeTab === "all" && (
        <div className="space-y-5">
          {/* Filter row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              {filteredResults.length} result
              {filteredResults.length !== 1 ? "s" : ""} shown
            </p>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-600">
                Filter by semester:
              </label>
              <select
                value={filterSem}
                onChange={(e) => setFilterSem(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                <option value="all">All Semesters</option>
                {semesterOptions.map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary stats */}
          {allResults.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  label: "Total Exams",
                  value: totalExams,
                  color: "text-blue-600",
                  bg: "from-blue-50 to-blue-100",
                  icon: "📝",
                },
                {
                  label: "Passed",
                  value: passed,
                  color: "text-green-600",
                  bg: "from-green-50 to-green-100",
                  icon: "✅",
                },
                {
                  label: "Failed",
                  value: failed,
                  color: "text-red-600",
                  bg: "from-red-50 to-red-100",
                  icon: "❌",
                },
                {
                  label: "Avg. Score",
                  value: avgPct ? `${avgPct}%` : "—",
                  color: "text-purple-600",
                  bg: "from-purple-50 to-purple-100",
                  icon: "📊",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`bg-gradient-to-br ${stat.bg} rounded-2xl px-5 py-4 flex items-center gap-3 border border-white shadow-sm`}
                >
                  <span className="text-2xl">{stat.icon}</span>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {stat.label}
                    </p>
                    <p className={`text-2xl font-extrabold ${stat.color}`}>
                      {stat.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Results table */}
          <SectionCard title="All Exam Results" noPad>
            {filteredResults.length === 0 ? (
              <EmptyState
                icon="📋"
                title="No results found"
                subtitle={
                  filterSem !== "all"
                    ? "No results for this semester."
                    : "Results will appear once published."
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50/80">
                    <tr>
                      {[
                        "#",
                        "Exam Name",
                        "Subject",
                        "Date",
                        "Marks Obtained",
                        "Total Marks",
                        "Percentage",
                        "Grade",
                        "Pass/Fail",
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
                    {filteredResults.map((result, idx) => {
                      const pct =
                        result.total_marks && result.marks_obtained != null
                          ? (
                              (result.marks_obtained / result.total_marks) *
                              100
                            ).toFixed(1)
                          : null;
                      return (
                        <tr
                          key={result.result_id || idx}
                          className="hover:bg-blue-50/30 transition-colors"
                        >
                          <td className="px-5 py-4 text-sm text-gray-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="px-5 py-4 text-sm font-semibold text-gray-900 max-w-[180px] truncate">
                            {result.exam_name || "—"}
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {result.subject_name || result.subject_code || "—"}
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap">
                            {formatDate(result.exam_date || result.result_date)}
                          </td>
                          <td className="px-5 py-4 text-sm font-bold text-gray-800">
                            {result.marks_obtained ?? "—"}
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-600">
                            {result.total_marks ?? "—"}
                          </td>
                          <td className="px-5 py-4 text-sm font-semibold whitespace-nowrap">
                            {pct !== null ? (
                              <span className={pctColor(pct)}>{pct}%</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <GradeBadge
                              grade={result.grade_letter || result.grade}
                            />
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <PassFailBadge status={result.pass_fail} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
