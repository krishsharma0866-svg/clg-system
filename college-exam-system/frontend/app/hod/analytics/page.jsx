"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { analyticsAPI, resultsAPI, studentsAPI } from "../../../utils/api";
import { getUserFromStorage, ROLES } from "../../../utils/auth";

/* ─── helpers ─────────────────────────────────────────────────────────────── */

const pct = (num, den) => (den ? Math.round((num / den) * 100) : 0);

/* ─── sub-components ──────────────────────────────────────────────────────── */

const StatCard = ({ label, value, sub, icon, color }) => {
  const palette = {
    purple: "bg-purple-50 border-purple-200 text-purple-600",
    green: "bg-green-50  border-green-200  text-green-600",
    blue: "bg-blue-50   border-blue-200   text-blue-600",
    amber: "bg-amber-50  border-amber-200  text-amber-600",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-600",
  };
  const cls = palette[color] || palette.purple;
  return (
    <div className={`rounded-xl border p-5 ${cls}`}>
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-3xl font-bold">{value ?? "—"}</p>
      <p className="text-sm font-medium mt-1 opacity-80">{label}</p>
      {sub && <p className="text-xs mt-1 opacity-60">{sub}</p>}
    </div>
  );
};

const ProgressBar = ({ label, value, count, total, color = "purple" }) => {
  const colorMap = {
    purple: "bg-purple-500",
    green: "bg-green-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
  };
  const bar = colorMap[color] || colorMap.purple;
  const w = Math.min(Math.max(value || 0, 0), 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-gray-700 truncate max-w-[60%]">
          {label}
        </span>
        <span className="font-semibold text-gray-800 ml-2">{value ?? 0}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2.5">
        <div
          className={`${bar} h-2.5 rounded-full transition-all duration-700`}
          style={{ width: `${w}%` }}
        />
      </div>
      {count != null && total != null && (
        <p className="text-xs text-gray-400">
          {count} passed of {total} students
        </p>
      )}
    </div>
  );
};

const GradeBadge = ({ grade }) => {
  const map = {
    O: "bg-purple-100 text-purple-800",
    "A+": "bg-indigo-100 text-indigo-800",
    A: "bg-blue-100   text-blue-800",
    "B+": "bg-teal-100   text-teal-800",
    B: "bg-green-100  text-green-800",
    C: "bg-yellow-100 text-yellow-800",
    F: "bg-red-100    text-red-800",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[grade] || "bg-gray-100 text-gray-700"}`}
    >
      {grade || "—"}
    </span>
  );
};

/* ─── derive analytics from raw results (fallback) ───────────────────────── */

function deriveAnalytics(results, students) {
  const subjectMap = {};
  results.forEach((r) => {
    const key = r.subject_name || String(r.subject_id) || "Unknown";
    if (!subjectMap[key])
      subjectMap[key] = { name: key, pass: 0, total: 0, marks: [] };
    subjectMap[key].total += 1;
    if (r.pass_fail === "PASS") subjectMap[key].pass += 1;
    const m = parseFloat(r.marks_obtained);
    if (!isNaN(m)) subjectMap[key].marks.push(m);
  });

  const subjectPassRates = Object.values(subjectMap).map((s) => ({
    subject_name: s.name,
    pass_rate: pct(s.pass, s.total),
    pass_count: s.pass,
    total_count: s.total,
    avg_marks: s.marks.length
      ? Math.round(s.marks.reduce((a, b) => a + b, 0) / s.marks.length)
      : null,
  }));

  const semMap = {};
  results.forEach((r) => {
    const sem =
      r.semester ||
      students.find((s) => String(s.user_id) === String(r.student_id))
        ?.semester ||
      "N/A";
    if (!semMap[sem])
      semMap[sem] = { semester: sem, pass: 0, total: 0, marks: [] };
    semMap[sem].total += 1;
    if (r.pass_fail === "PASS") semMap[sem].pass += 1;
    const m = parseFloat(r.marks_obtained);
    if (!isNaN(m)) semMap[sem].marks.push(m);
  });

  const semesterWise = Object.values(semMap)
    .sort((a, b) => String(a.semester).localeCompare(String(b.semester)))
    .map((s) => ({
      semester: s.semester,
      pass_rate: pct(s.pass, s.total),
      total_exams: s.total,
      avg_marks: s.marks.length
        ? Math.round(s.marks.reduce((a, b) => a + b, 0) / s.marks.length)
        : null,
    }));

  const stuMap = {};
  results.forEach((r) => {
    const id = r.student_id;
    if (!id) return;
    if (!stuMap[id]) {
      stuMap[id] = {
        student_id: id,
        name: r.student_name || `Student #${id}`,
        marks: [],
        pass: 0,
        total: 0,
      };
    }
    const m = parseFloat(r.marks_obtained);
    if (!isNaN(m)) stuMap[id].marks.push(m);
    stuMap[id].total += 1;
    if (r.pass_fail === "PASS") stuMap[id].pass += 1;
  });

  const topStudents = Object.values(stuMap)
    .map((s) => ({
      ...s,
      avg_marks: s.marks.length
        ? parseFloat(
            (s.marks.reduce((a, b) => a + b, 0) / s.marks.length).toFixed(1),
          )
        : 0,
      pass_rate: pct(s.pass, s.total),
    }))
    .sort((a, b) => b.avg_marks - a.avg_marks)
    .slice(0, 10);

  const allMarks = results
    .map((r) => parseFloat(r.marks_obtained))
    .filter((n) => !isNaN(n));
  const passTotal = results.filter((r) => r.pass_fail === "PASS").length;

  return {
    subjectPassRates,
    semesterWise,
    topStudents,
    overall: {
      total_students: students.length,
      total_results: results.length,
      pass_count: passTotal,
      pass_rate: pct(passTotal, results.length),
      avg_marks: allMarks.length
        ? Math.round(allMarks.reduce((a, b) => a + b, 0) / allMarks.length)
        : null,
    },
  };
}

/* ─── Main Page ───────────────────────────────────────────────────────────── */

export default function HODAnalyticsPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dataSource, setDataSource] = useState("");
  const [semFilter, setSemFilter] = useState("");

  const loadAnalytics = useCallback(async (currentUser) => {
    setLoading(true);
    setError("");
    setDataSource("");
    const dept = currentUser?.department || "";

    try {
      let analyticsData = null;
      try {
        const res = await analyticsAPI.getDepartmentAnalytics({
          department: dept,
        });
        if (res?.data?.status === "success" && res.data.data) {
          analyticsData = res.data.data;
          setDataSource("api");
        }
      } catch (apiErr) {
        console.warn("Analytics API unavailable, falling back:", apiErr);
      }

      if (analyticsData) {
        setAnalytics(analyticsData);
        setLoading(false);
        return;
      }

      const [resultsRes, studentsRes] = await Promise.allSettled([
        resultsAPI.getAll({ department: dept }),
        studentsAPI.getAll({ department: dept }),
      ]);

      const rawResults =
        resultsRes.status === "fulfilled"
          ? Array.isArray(resultsRes.value?.data?.data)
            ? resultsRes.value.data.data
            : []
          : [];
      const rawStudents =
        studentsRes.status === "fulfilled"
          ? Array.isArray(studentsRes.value?.data?.data)
            ? studentsRes.value.data.data
            : []
          : [];

      if (rawResults.length === 0 && rawStudents.length === 0) {
        setError(
          "No data available yet. Analytics will appear once exams are completed.",
        );
        setLoading(false);
        return;
      }

      setAnalytics(deriveAnalytics(rawResults, rawStudents));
      setDataSource("fallback");
    } catch (err) {
      console.error("Analytics load error:", err);
      setError("Failed to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUserFromStorage();
    if (!u || u.role !== ROLES.HOD) {
      router.push("/auth/login");
      return;
    }
    setUser(u);
    loadAnalytics(u);
  }, [loadAnalytics, router]);

  const subjectPassRates =
    analytics?.subjectPassRates || analytics?.subject_pass_rates || [];
  const topStudents = analytics?.topStudents || analytics?.top_students || [];
  const semRows = analytics?.semesterWise || analytics?.semester_wise || [];
  const overall = analytics?.overall || {};

  const filteredSemRows = semFilter
    ? semRows.filter((s) => String(s.semester) === semFilter)
    : semRows;

  if (loading) {
    return (
      <div className="space-y-6 pb-10 animate-pulse">
        <div className="h-36 bg-purple-100 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-gray-100 rounded-xl" />
          <div className="h-64 bg-gray-100 rounded-xl" />
        </div>
        <div className="h-64 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-purple-200 text-sm font-medium uppercase tracking-wider mb-1">
              Department Analytics
            </p>
            <h1 className="text-3xl font-bold">
              {user?.department || "Department"} Performance
            </h1>
            <p className="text-purple-200 mt-1 text-sm">
              Insights on exams, results and student performance
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {dataSource === "fallback" && (
              <span className="bg-amber-400/30 border border-amber-300/50 text-amber-100 text-xs px-3 py-1.5 rounded-full">
                ⚠ Derived from results data
              </span>
            )}
            <button
              onClick={() => loadAnalytics(user)}
              className="bg-white/20 hover:bg-white/30 border border-white/30 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
          <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
          <div>
            <p className="text-amber-800 font-medium text-sm">{error}</p>
            <button
              onClick={() => loadAnalytics(user)}
              className="mt-2 text-amber-700 text-xs underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Overall Stats */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Students"
            value={overall.total_students ?? "—"}
            icon="🎓"
            color="purple"
          />
          <StatCard
            label="Overall Pass Rate"
            value={overall.pass_rate != null ? `${overall.pass_rate}%` : "—"}
            sub={`${overall.pass_count ?? 0} of ${overall.total_results ?? 0} attempts`}
            icon="✅"
            color="green"
          />
          <StatCard
            label="Avg Marks"
            value={overall.avg_marks ?? "—"}
            sub="Dept average"
            icon="📊"
            color="blue"
          />
          <StatCard
            label="Subjects Tracked"
            value={subjectPassRates.length || "—"}
            icon="📚"
            color="indigo"
          />
        </div>
      )}

      {/* Subject Pass Rates + Top Students */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pass Rates */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">
            Pass Rate per Subject
          </h2>
          <p className="text-sm text-gray-500 mb-5">
            Percentage of students who passed each subject
          </p>
          {subjectPassRates.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <div className="text-4xl mb-2">📚</div>
              <p className="text-sm">No subject data available</p>
            </div>
          ) : (
            <div className="space-y-5">
              {[...subjectPassRates]
                .sort((a, b) => (b.pass_rate ?? 0) - (a.pass_rate ?? 0))
                .map((s, i) => (
                  <ProgressBar
                    key={s.subject_id || s.subject_name || i}
                    label={s.subject_name || `Subject ${s.subject_id}`}
                    value={s.pass_rate ?? 0}
                    count={s.pass_count}
                    total={s.total_count}
                    color={
                      (s.pass_rate ?? 0) >= 75
                        ? "green"
                        : (s.pass_rate ?? 0) >= 50
                          ? "amber"
                          : "red"
                    }
                  />
                ))}
            </div>
          )}
        </div>

        {/* Top Students */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">
            Top Performing Students
          </h2>
          <p className="text-sm text-gray-500 mb-5">
            Ranked by average marks across all exams
          </p>
          {topStudents.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <div className="text-4xl mb-2">🏆</div>
              <p className="text-sm">No student performance data available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2.5 px-2 text-gray-500 font-medium">
                      #
                    </th>
                    <th className="text-left py-2.5 px-2 text-gray-500 font-medium">
                      Student
                    </th>
                    <th className="text-center py-2.5 px-2 text-gray-500 font-medium">
                      Avg Marks
                    </th>
                    <th className="text-center py-2.5 px-2 text-gray-500 font-medium hidden sm:table-cell">
                      Pass Rate
                    </th>
                    <th className="text-center py-2.5 px-2 text-gray-500 font-medium hidden md:table-cell">
                      CGPA
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {topStudents.map((s, i) => (
                    <tr
                      key={s.student_id || i}
                      className="hover:bg-purple-50/30 transition-colors"
                    >
                      <td className="py-3 px-2">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            i === 0
                              ? "bg-yellow-400 text-white"
                              : i === 1
                                ? "bg-gray-300 text-gray-700"
                                : i === 2
                                  ? "bg-orange-300 text-white"
                                  : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {i + 1}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xs font-bold flex-shrink-0">
                            {(s.name || s.full_name || "?")[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-800 truncate max-w-[110px]">
                              {s.name ||
                                s.full_name ||
                                `Student #${s.student_id}`}
                            </p>
                            {s.enrollment_no && (
                              <p className="text-xs text-gray-400">
                                {s.enrollment_no}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center font-semibold text-gray-800">
                        {s.avg_marks ?? s.average_marks ?? "—"}
                      </td>
                      <td className="py-3 px-2 text-center hidden sm:table-cell">
                        {s.pass_rate != null ? (
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              s.pass_rate >= 75
                                ? "bg-green-100 text-green-700"
                                : s.pass_rate >= 50
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {s.pass_rate}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-2 text-center font-medium text-gray-700 hidden md:table-cell">
                        {s.cgpa ?? s.current_cgpa ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Subject Average Marks cards */}
      {subjectPassRates.some((s) => s.avg_marks != null) && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">
            Subject-wise Average Marks
          </h2>
          <p className="text-sm text-gray-500 mb-5">
            Average score across all students per subject
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {[...subjectPassRates]
              .filter((s) => s.avg_marks != null)
              .sort((a, b) => (b.avg_marks ?? 0) - (a.avg_marks ?? 0))
              .map((s, i) => {
                const score = s.avg_marks ?? 0;
                const maxM = s.total_marks || 100;
                const sp = Math.round((score / maxM) * 100);
                return (
                  <div
                    key={s.subject_id || s.subject_name || i}
                    className="border border-gray-100 rounded-xl p-4 text-center hover:border-purple-200 hover:bg-purple-50/30 transition-all"
                  >
                    <p className="text-2xl font-bold text-purple-600">
                      {score}
                    </p>
                    {s.total_marks && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        / {s.total_marks}
                      </p>
                    )}
                    <p
                      className="text-xs font-medium text-gray-700 mt-2 truncate"
                      title={s.subject_name}
                    >
                      {s.subject_name || `Subject ${s.subject_id}`}
                    </p>
                    <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${sp >= 75 ? "bg-green-400" : sp >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                        style={{ width: `${Math.min(sp, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Semester-wise Performance */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Semester-wise Performance
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Pass rates and averages by semester
            </p>
          </div>
          {semRows.length > 1 && (
            <select
              value={semFilter}
              onChange={(e) => setSemFilter(e.target.value)}
              className="sm:w-44 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
            >
              <option value="">All Semesters</option>
              {semRows.map((s) => (
                <option key={s.semester} value={String(s.semester)}>
                  Semester {s.semester}
                </option>
              ))}
            </select>
          )}
        </div>

        {filteredSemRows.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <div className="text-4xl mb-2">📅</div>
            <p className="text-sm">No semester data available</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-purple-50 border-b border-purple-100">
                <tr>
                  <th className="text-left py-3 px-4 text-purple-700 font-semibold">
                    Semester
                  </th>
                  <th className="text-center py-3 px-4 text-purple-700 font-semibold">
                    Total Exams
                  </th>
                  <th className="text-center py-3 px-4 text-purple-700 font-semibold">
                    Avg Marks
                  </th>
                  <th className="text-left py-3 px-4 text-purple-700 font-semibold">
                    Pass Rate
                  </th>
                  <th className="text-center py-3 px-4 text-purple-700 font-semibold hidden md:table-cell">
                    Grade
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredSemRows.map((s, i) => {
                  const rate = s.pass_rate ?? 0;
                  const grade =
                    rate >= 90
                      ? "O"
                      : rate >= 80
                        ? "A+"
                        : rate >= 70
                          ? "A"
                          : rate >= 60
                            ? "B+"
                            : rate >= 50
                              ? "B"
                              : rate >= 40
                                ? "C"
                                : "F";
                  return (
                    <tr
                      key={s.semester || i}
                      className="hover:bg-purple-50/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-xs flex-shrink-0">
                            S{s.semester}
                          </div>
                          <span className="font-medium text-gray-800">
                            Semester {s.semester}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center text-gray-700 font-medium">
                        {s.total_exams ?? s.exam_count ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center text-gray-700 font-semibold">
                        {s.avg_marks ?? s.average_marks ?? "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 max-w-[120px] bg-gray-100 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                rate >= 75
                                  ? "bg-green-500"
                                  : rate >= 50
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              }`}
                              style={{ width: `${Math.min(rate, 100)}%` }}
                            />
                          </div>
                          <span
                            className={`text-sm font-semibold ${
                              rate >= 75
                                ? "text-green-600"
                                : rate >= 50
                                  ? "text-amber-600"
                                  : "text-red-600"
                            }`}
                          >
                            {rate}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center hidden md:table-cell">
                        <GradeBadge grade={grade} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {filteredSemRows.length > 1 && (
                <tfoot className="border-t-2 border-purple-100 bg-purple-50/50">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-purple-700">
                      Overall
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-purple-700">
                      {filteredSemRows.reduce(
                        (a, s) => a + (s.total_exams ?? s.exam_count ?? 0),
                        0,
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-purple-700">
                      {(() => {
                        const vals = filteredSemRows
                          .map((s) => s.avg_marks ?? s.average_marks)
                          .filter((n) => n != null);
                        return vals.length
                          ? Math.round(
                              vals.reduce((a, b) => a + b, 0) / vals.length,
                            )
                          : "—";
                      })()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-purple-700">
                      {(() => {
                        const vals = filteredSemRows.map(
                          (s) => s.pass_rate ?? 0,
                        );
                        const avg = vals.length
                          ? Math.round(
                              vals.reduce((a, b) => a + b, 0) / vals.length,
                            )
                          : 0;
                        return `${avg}% avg`;
                      })()}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
