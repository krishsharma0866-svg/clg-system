"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  adminAPI,
  facultyAPI,
  studentsAPI,
  subjectsAPI,
  examsAPI,
  resultsAPI,
  authAPI,
} from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

const formatDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/* ── mini bar chart (div-based) ──────────────────────────────── */
function BarChart({ data, colorClass = "bg-blue-500" }) {
  if (!data || data.length === 0)
    return <p className="text-gray-400 text-sm">No data available</p>;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-3 h-28">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center flex-1 gap-1">
          <span className="text-xs font-semibold text-gray-600">{d.value}</span>
          <div
            className="w-full rounded-t-md transition-all duration-500"
            style={{ height: `${Math.max(4, (d.value / maxVal) * 80)}px` }}
            title={`${d.label}: ${d.value}`}
          >
            <div className={`w-full h-full rounded-t-md ${colorClass}`} />
          </div>
          <span className="text-xs text-gray-500 text-center leading-tight">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── pass/fail ratio bar ─────────────────────────────────────── */
function PassFailBar({ pass, fail }) {
  const total = pass + fail;
  if (total === 0)
    return <p className="text-gray-400 text-sm">No results yet</p>;
  const passWidth = Math.round((pass / total) * 100);
  return (
    <div className="space-y-2">
      <div className="flex overflow-hidden rounded-full h-6 bg-gray-100">
        <div
          className="bg-green-500 h-full flex items-center justify-center text-white text-xs font-semibold transition-all"
          style={{ width: `${passWidth}%` }}
        >
          {passWidth >= 15 ? `${passWidth}%` : ""}
        </div>
        <div className="bg-red-400 h-full flex items-center justify-center text-white text-xs font-semibold flex-1">
          {100 - passWidth >= 15 ? `${100 - passWidth}%` : ""}
        </div>
      </div>
      <div className="flex gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-green-500 rounded-full inline-block" />{" "}
          Pass: {pass}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-red-400 rounded-full inline-block" />{" "}
          Fail: {fail}
        </span>
      </div>
    </div>
  );
}

export default function HODDashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [faculty, setFaculty] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [dashStats, setDashStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const userData = getUserFromStorage();
      setUser(userData);

      const [meRes, adminRes, facRes, stuRes, subRes, exRes, resRes] =
        await Promise.all([
          authAPI.me(),
          adminAPI.getDashboard(),
          facultyAPI.getAll(),
          studentsAPI.getAll(),
          subjectsAPI.getAll(),
          examsAPI.getAll(),
          resultsAPI.getAll(),
        ]);

      if (meRes.data?.status === "success")
        setProfile(meRes.data.data?.profile || meRes.data.data);
      if (adminRes.data?.status === "success") setDashStats(adminRes.data.data);
      if (facRes.data?.status === "success") setFaculty(facRes.data.data || []);
      if (stuRes.data?.status === "success")
        setStudents(stuRes.data.data || []);
      if (subRes.data?.status === "success")
        setSubjects(subRes.data.data || []);
      if (exRes.data?.status === "success") setExams(exRes.data.data || []);
      if (resRes.data?.status === "success") setResults(resRes.data.data || []);
    } catch (err) {
      console.error(err);
      notify("Failed to load some data", "error");
    } finally {
      setLoading(false);
    }
  };

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  /* ── derived ──────────────────────────────────────────────── */
  const passCount = results.filter((r) => r.pass_fail === "PASS").length;
  const failCount = results.filter((r) => r.pass_fail === "FAIL").length;
  const publishedRes = results.filter((r) => r.is_published == 1).length;

  // Per-semester student count for bar chart
  const semStudentData = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
    label: `S${sem}`,
    value: students.filter((s) => Number(s.semester) === sem).length,
  }));

  // Per-semester CGPA trend (avg)
  const semCgpaData = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
    const semStuds = students.filter(
      (s) => Number(s.semester) === sem && s.current_cgpa,
    );
    const avg =
      semStuds.length > 0
        ? (
            semStuds.reduce((sum, s) => sum + Number(s.current_cgpa || 0), 0) /
            semStuds.length
          ).toFixed(1)
        : 0;
    return { label: `S${sem}`, value: Number(avg) };
  });

  // Faculty performance table
  const facultyPerf = faculty.slice(0, 8).map((f) => ({
    ...f,
    examsCreated: exams.filter(
      (e) => String(e.faculty_id) === String(f.faculty_id),
    ).length,
    resultsPublished: results.filter(
      (r) =>
        exams.some(
          (e) =>
            String(e.exam_id) === String(r.exam_id) &&
            String(e.faculty_id) === String(f.faculty_id),
        ) && r.is_published == 1,
    ).length,
  }));

  // Subject coverage
  const subjectsWithFaculty = subjects.filter((s) => s.faculty_id).length;
  const subjectsWithoutFaculty = subjects.length - subjectsWithFaculty;

  // Exams this semester (filter by current year)
  const currentYear = new Date().getFullYear();
  const examsThisSemester = exams.filter((e) =>
    e.exam_date?.includes(String(currentYear)),
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Loading HOD dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-medium
          ${notification.type === "error" ? "bg-red-500" : "bg-green-500"}`}
        >
          {notification.message}
        </div>
      )}

      {/* ── welcome banner ─────────────────────────────────── */}
      <div className="bg-gradient-to-r from-emerald-700 to-teal-500 text-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              {profile?.full_name || user?.full_name || "Head of Department"}
            </h1>
            <p className="text-emerald-100 mt-1 text-sm">
              Head of Department – Control Panel
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-emerald-100 text-sm">
              {(profile?.department || dashStats?.department) && (
                <span>🏢 {profile?.department || dashStats?.department}</span>
              )}
              {profile?.employee_id && <span>🪪 {profile.employee_id}</span>}
              {(profile?.email || user?.email) && (
                <span>✉️ {profile?.email || user?.email}</span>
              )}
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link
              href="/hod/analytics"
              className="bg-white text-emerald-700 px-4 py-2 rounded-lg font-semibold text-sm hover:bg-emerald-50 transition"
            >
              View Analytics
            </Link>
            <Link
              href="/hod/approvals"
              className="bg-emerald-600 border border-white text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-emerald-800 transition"
            >
              Approvals
            </Link>
          </div>
        </div>
      </div>

      {/* ── department overview cards ──────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Faculty",
            value: faculty.length,
            color: "text-blue-600",
            bg: "bg-blue-50",
            icon: "👨‍🏫",
            link: "/hod/faculty",
          },
          {
            label: "Total Students",
            value: students.length,
            color: "text-green-600",
            bg: "bg-green-50",
            icon: "👨‍🎓",
            link: "/hod/department",
          },
          {
            label: "Total Subjects",
            value: subjects.length,
            color: "text-purple-600",
            bg: "bg-purple-50",
            icon: "📚",
            link: "/hod/department",
          },
          {
            label: "Exams This Year",
            value: examsThisSemester,
            color: "text-orange-600",
            bg: "bg-orange-50",
            icon: "📝",
            link: "/hod/exams",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} rounded-xl p-5 shadow-sm hover:shadow-md transition`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{card.icon}</span>
              <Link
                href={card.link}
                className="text-xs text-blue-600 hover:underline"
              >
                View →
              </Link>
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-sm text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* ── charts row ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pass/Fail Ratio */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">
            Overall Pass / Fail Ratio
          </h2>
          {results.length === 0 ? (
            <div className="text-center py-6 text-gray-400">
              <span className="text-3xl">📊</span>
              <p className="mt-2 text-sm">No results data yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              <PassFailBar pass={passCount} fail={failCount} />
              <div className="grid grid-cols-3 gap-3 text-center mt-4">
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-lg font-bold text-gray-800">
                    {results.length}
                  </p>
                  <p className="text-xs text-gray-500">Total</p>
                </div>
                <div className="bg-green-50 rounded-lg p-2">
                  <p className="text-lg font-bold text-green-600">
                    {passCount}
                  </p>
                  <p className="text-xs text-gray-500">Pass</p>
                </div>
                <div className="bg-red-50 rounded-lg p-2">
                  <p className="text-lg font-bold text-red-500">{failCount}</p>
                  <p className="text-xs text-gray-500">Fail</p>
                </div>
              </div>
              <p className="text-sm text-gray-500 text-center">
                Pass Rate:{" "}
                <strong className="text-green-600">
                  {results.length > 0
                    ? `${Math.round((passCount / results.length) * 100)}%`
                    : "—"}
                </strong>
              </p>
            </div>
          )}
        </div>

        {/* Students per Semester */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">Students per Semester</h2>
          <BarChart data={semStudentData} colorClass="bg-blue-500" />
        </div>

        {/* CGPA Trend */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">Avg CGPA by Semester</h2>
          <BarChart data={semCgpaData} colorClass="bg-emerald-500" />
          <p className="text-xs text-gray-400 mt-2 text-center">
            Based on enrolled students' current CGPA
          </p>
        </div>
      </div>

      {/* ── faculty performance table ──────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Faculty Performance</h2>
          <Link
            href="/hod/faculty"
            className="text-xs text-blue-600 hover:underline"
          >
            View All →
          </Link>
        </div>
        {faculty.length === 0 ? (
          <p className="text-gray-400 text-sm py-4">
            No faculty members found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Faculty",
                    "Designation",
                    "Department",
                    "Subjects",
                    "Exams Created",
                    "Results Published",
                    "Status",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {facultyPerf.map((f) => (
                  <tr key={f.faculty_id} className="text-sm hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {(f.full_name || "?").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {f.full_name}
                          </p>
                          <p className="text-xs text-gray-400">{f.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {f.designation || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {f.department || "—"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-blue-600">
                        {
                          subjects.filter(
                            (s) =>
                              String(s.faculty_id) === String(f.faculty_id),
                          ).length
                        }
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-purple-600">
                        {f.examsCreated}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-green-600">
                        {f.resultsPublished}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold
                        ${f.is_active == 1 || f.status === "ACTIVE" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}
                      >
                        {f.is_active == 1 || f.status === "ACTIVE"
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── student performance overview ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student stats per semester */}
        <div className="bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              Student Overview by Semester
            </h2>
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const semStuds = students.filter(
                (s) => Number(s.semester) === sem,
              );
              if (semStuds.length === 0) return null;
              const avgCgpa =
                semStuds.filter((s) => s.current_cgpa).length > 0
                  ? (
                      semStuds.reduce(
                        (sum, s) => sum + Number(s.current_cgpa || 0),
                        0,
                      ) / semStuds.length
                    ).toFixed(2)
                  : "—";
              return (
                <div
                  key={sem}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-blue-50 transition"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 text-sm font-bold flex items-center justify-center flex-shrink-0">
                    S{sem}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-800">
                        Semester {sem}
                      </span>
                      <span className="text-gray-500">
                        {semStuds.length} students
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mt-0.5">
                      <span>
                        Avg CGPA:{" "}
                        <strong className="text-emerald-600">{avgCgpa}</strong>
                      </span>
                      <div className="w-24 bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-emerald-500 h-1.5 rounded-full"
                          style={{
                            width: `${Math.min(100, (students.filter((s) => Number(s.semester) === sem).length / Math.max(...[1, 2, 3, 4, 5, 6, 7, 8].map((s) => students.filter((st) => Number(st.semester) === s).length), 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subject coverage */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">Subject Coverage</h2>

          {/* Coverage summary */}
          <div className="grid grid-cols-3 gap-3 mb-4 text-center">
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-xl font-bold text-green-600">
                {subjectsWithFaculty}
              </p>
              <p className="text-xs text-gray-500">Assigned</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <p className="text-xl font-bold text-red-500">
                {subjectsWithoutFaculty}
              </p>
              <p className="text-xs text-gray-500">Unassigned</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-xl font-bold text-blue-600">
                {subjects.length}
              </p>
              <p className="text-xs text-gray-500">Total</p>
            </div>
          </div>

          {/* Coverage bar */}
          {subjects.length > 0 && (
            <div className="mb-4">
              <div className="flex overflow-hidden rounded-full h-4 bg-gray-100">
                <div
                  className="bg-green-500 h-full rounded-l-full transition-all"
                  style={{
                    width: `${(subjectsWithFaculty / subjects.length) * 100}%`,
                  }}
                />
                <div className="bg-red-400 h-full flex-1 rounded-r-full" />
              </div>
              <p className="text-xs text-gray-500 mt-1 text-center">
                {Math.round((subjectsWithFaculty / subjects.length) * 100)}%
                coverage
              </p>
            </div>
          )}

          {/* Subject list with faculty */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {subjects.slice(0, 10).map((sub) => {
              const assignedFaculty = faculty.find(
                (f) => String(f.faculty_id) === String(sub.faculty_id),
              );
              return (
                <div
                  key={sub.subject_id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-gray-100 text-sm"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">
                      {sub.subject_name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {sub.subject_code} · Sem {sub.semester}
                    </p>
                  </div>
                  {assignedFaculty ? (
                    <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                      {assignedFaculty.full_name?.split(" ")[0] || "Assigned"}
                    </span>
                  ) : (
                    <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                      Unassigned
                    </span>
                  )}
                </div>
              );
            })}
            {subjects.length > 10 && (
              <p className="text-xs text-gray-400 text-center">
                +{subjects.length - 10} more subjects
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── pending approvals ──────────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Pending Approvals</h2>
          <Link
            href="/hod/approvals"
            className="text-xs text-blue-600 hover:underline"
          >
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: "📊",
              title: "Results to Approve",
              desc: `${results.filter((r) => !r.is_published).length} result sets pending publication`,
              color: "border-yellow-200 bg-yellow-50",
              textColor: "text-yellow-800",
              link: "/hod/approvals",
            },
            {
              icon: "📝",
              title: "Exam Schedules",
              desc: `${exams.filter((e) => e.status === "SCHEDULED").length} upcoming scheduled exams`,
              color: "border-blue-200 bg-blue-50",
              textColor: "text-blue-800",
              link: "/hod/exams",
            },
            {
              icon: "📚",
              title: "Unassigned Subjects",
              desc: `${subjectsWithoutFaculty} subjects need faculty assignment`,
              color: "border-red-200 bg-red-50",
              textColor: "text-red-800",
              link: "/hod/department",
            },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.link}
              className={`border rounded-xl p-4 ${item.color} hover:shadow-md transition block`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{item.icon}</span>
                <div>
                  <p className={`font-semibold text-sm ${item.textColor}`}>
                    {item.title}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">{item.desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── quick actions ──────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              href: "/hod/analytics",
              icon: "📈",
              label: "View Analytics",
              bg: "bg-blue-50   border-blue-200   hover:bg-blue-100",
            },
            {
              href: "/hod/approvals",
              icon: "✅",
              label: "Approve Results",
              bg: "bg-green-50  border-green-200  hover:bg-green-100",
            },
            {
              href: "/hod/faculty",
              icon: "👨‍🏫",
              label: "Faculty Report",
              bg: "bg-purple-50 border-purple-200 hover:bg-purple-100",
            },
            {
              href: "/hod/department",
              icon: "📊",
              label: "Student Report",
              bg: "bg-yellow-50 border-yellow-200 hover:bg-yellow-100",
            },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition hover:shadow-md ${action.bg}`}
            >
              <span className="text-3xl">{action.icon}</span>
              <span className="text-sm font-semibold text-gray-700">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── department stats summary ────────────────────────── */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 p-5">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          Department Summary
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Avg Pass Rate",
              value:
                results.length > 0
                  ? `${Math.round((passCount / results.length) * 100)}%`
                  : "—",
              icon: "📈",
              color: "text-green-600",
            },
            {
              label: "Published Results",
              value: publishedRes,
              icon: "🚀",
              color: "text-blue-600",
            },
            {
              label: "Active Exams",
              value: exams.filter((e) =>
                ["SCHEDULED", "ONGOING"].includes(e.status),
              ).length,
              icon: "⏳",
              color: "text-orange-600",
            },
            {
              label: "Total Results",
              value: results.length,
              icon: "📋",
              color: "text-purple-600",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-lg p-4 shadow-sm text-center"
            >
              <span className="text-2xl block mb-1">{item.icon}</span>
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-xs text-gray-500 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
