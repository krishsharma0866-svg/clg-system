"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { examsAPI, studentsAPI, resultsAPI } from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

/* ── grade scale ─────────────────────────────────────────────── */
const GRADE_SCALE = [
  {
    min: 90,
    letter: "O",
    label: "Outstanding",
    color: "bg-purple-100 text-purple-800",
  },
  {
    min: 80,
    letter: "A+",
    label: "Excellent",
    color: "bg-blue-100   text-blue-800",
  },
  {
    min: 70,
    letter: "A",
    label: "Very Good",
    color: "bg-cyan-100   text-cyan-800",
  },
  {
    min: 60,
    letter: "B+",
    label: "Good",
    color: "bg-green-100  text-green-800",
  },
  {
    min: 50,
    letter: "B",
    label: "Average",
    color: "bg-lime-100   text-lime-800",
  },
  {
    min: 40,
    letter: "C",
    label: "Pass",
    color: "bg-yellow-100 text-yellow-800",
  },
  { min: 0, letter: "F", label: "Fail", color: "bg-red-100    text-red-800" },
];

const getGrade = (marks, total) => {
  if (marks === "" || marks === null || marks === undefined || total <= 0)
    return null;
  const pct = (Number(marks) / Number(total)) * 100;
  return (
    GRADE_SCALE.find((g) => pct >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1]
  );
};

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none"
          >
            &times;
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export default function FacultyResults() {
  const searchParams = useSearchParams();

  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]); // [{student_id, full_name, enrollment_no, marks_obtained, result_id, saved, saving, saveError}]
  const [selectedExam, setSelectedExam] = useState(null);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);

  /* ── initial load ────────────────────────────────────────── */
  useEffect(() => {
    loadExams();
  }, []);

  /* ── pre-select exam from URL param ─────────────────────── */
  useEffect(() => {
    const examId = searchParams.get("exam_id");
    if (examId && exams.length > 0) {
      const found = exams.find((e) => String(e.exam_id) === String(examId));
      if (found) selectExam(found);
    }
  }, [searchParams, exams]);

  const loadExams = async () => {
    try {
      const user = getUserFromStorage();
      const params = user?.user_id ? { faculty_id: user.user_id } : {};
      const res = await examsAPI.getAll(params);
      if (res.data?.status === "success") {
        const all = res.data.data || [];
        // show only COMPLETED + SCHEDULED (can pre-enter results)
        setExams(
          all.filter((e) =>
            ["COMPLETED", "SCHEDULED", "ONGOING"].includes(e.status),
          ),
        );
      }
    } catch (err) {
      console.error(err);
      notify("Failed to load exams", "error");
    } finally {
      setLoadingExams(false);
    }
  };

  /* ── select exam → load students & existing results ─────── */
  const selectExam = useCallback(async (exam) => {
    setSelectedExam(exam);
    setStudents([]);
    setLoadingStudents(true);
    try {
      const [studRes, resRes] = await Promise.all([
        studentsAPI.getAll({ branch: exam.branch, semester: exam.semester }),
        resultsAPI.getAll({ exam_id: exam.exam_id }),
      ]);

      const allStudents =
        studRes.data?.status === "success" ? studRes.data.data || [] : [];
      const existingResults =
        resRes.data?.status === "success" ? resRes.data.data || [] : [];

      // build result map keyed by student_id
      const resultMap = {};
      existingResults.forEach((r) => {
        resultMap[r.student_id] = r;
      });

      const built = allStudents.map((s) => {
        const existing = resultMap[s.student_id] || resultMap[s.user_id];
        return {
          student_id: s.student_id || s.user_id,
          full_name: s.full_name,
          enrollment_no: s.enrollment_no,
          marks_obtained: existing ? existing.marks_obtained : "",
          result_id: existing ? existing.result_id : null,
          saved: !!existing,
          saving: false,
          saveError: "",
        };
      });
      setStudents(built);
    } catch (err) {
      console.error(err);
      notify("Failed to load students / results", "error");
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  /* ── update marks for a student row ─────────────────────── */
  const updateMarks = (studentId, value) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student_id === studentId
          ? { ...s, marks_obtained: value, saved: false, saveError: "" }
          : s,
      ),
    );
  };

  /* ── save single student result ─────────────────────────── */
  const saveOne = async (studentId) => {
    const row = students.find((s) => s.student_id === studentId);
    if (!row || !selectedExam) return;
    const marks = Number(row.marks_obtained);
    if (row.marks_obtained === "" || isNaN(marks)) {
      setStudents((prev) =>
        prev.map((s) =>
          s.student_id === studentId
            ? { ...s, saveError: "Enter valid marks" }
            : s,
        ),
      );
      return;
    }
    if (marks < 0 || marks > selectedExam.total_marks) {
      setStudents((prev) =>
        prev.map((s) =>
          s.student_id === studentId
            ? { ...s, saveError: `Must be 0–${selectedExam.total_marks}` }
            : s,
        ),
      );
      return;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.student_id === studentId ? { ...s, saving: true, saveError: "" } : s,
      ),
    );

    try {
      const payload = {
        student_id: row.student_id,
        exam_id: selectedExam.exam_id,
        marks_obtained: marks,
        total_marks: selectedExam.total_marks,
        passing_marks: selectedExam.passing_marks || 40,
      };
      if (row.result_id) payload.result_id = row.result_id;

      const res = await resultsAPI.store(payload);
      const newId = res.data?.data?.result_id || row.result_id;
      const msg =
        res.data?.status === "success"
          ? ""
          : res.data?.message || "Save failed";

      setStudents((prev) =>
        prev.map((s) =>
          s.student_id === studentId
            ? {
                ...s,
                saving: false,
                saved: !msg,
                saveError: msg,
                result_id: newId || s.result_id,
              }
            : s,
        ),
      );
      if (!msg) notify(`Saved marks for ${row.full_name}`);
      else notify(msg, "error");
    } catch (err) {
      const errMsg = err.response?.data?.message || "Server error";
      setStudents((prev) =>
        prev.map((s) =>
          s.student_id === studentId
            ? { ...s, saving: false, saveError: errMsg }
            : s,
        ),
      );
      notify(errMsg, "error");
    }
  };

  /* ── bulk save all ───────────────────────────────────────── */
  const saveAll = async () => {
    const unsaved = students.filter(
      (s) => s.marks_obtained !== "" && s.marks_obtained !== null && !s.saved,
    );
    if (unsaved.length === 0) {
      notify("Nothing new to save");
      return;
    }
    for (const s of unsaved) {
      await saveOne(s.student_id);
    }
    notify(`Saved ${unsaved.length} result(s)`);
  };

  /* ── publish results ─────────────────────────────────────── */
  const publishResults = async () => {
    if (!selectedExam) return;
    setPublishing(true);
    try {
      const res = await resultsAPI.publish(selectedExam.exam_id);
      if (res.data?.status === "success") {
        notify("Results published successfully! Students can now view them.");
        setShowPublishConfirm(false);
        // refresh
        selectExam(selectedExam);
      } else {
        notify(res.data?.message || "Publish failed", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setPublishing(false);
    }
  };

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  /* ── computed stats ──────────────────────────────────────── */
  const savedCount = students.filter((s) => s.saved).length;
  const enteredCount = students.filter((s) => s.marks_obtained !== "").length;
  const passCount = selectedExam
    ? students.filter(
        (s) => Number(s.marks_obtained) >= (selectedExam.passing_marks || 40),
      ).length
    : 0;
  const failCount = enteredCount - passCount;

  /* ── loading ─────────────────────────────────────────────── */
  if (loadingExams) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500">Loading exams…</p>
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

      {/* header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Results Entry</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Enter and manage exam results for your students
        </p>
      </div>

      {/* exam selector */}
      <div className="bg-white rounded-xl shadow p-5">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Select Exam
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedExam?.exam_id || ""}
            onChange={(e) => {
              const exam = exams.find(
                (ex) => String(ex.exam_id) === e.target.value,
              );
              if (exam) selectExam(exam);
              else {
                setSelectedExam(null);
                setStudents([]);
              }
            }}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Select an exam --</option>
            {exams.map((ex) => (
              <option key={ex.exam_id} value={ex.exam_id}>
                {ex.exam_name} ({ex.exam_type || "Exam"}) – {ex.exam_date} –{" "}
                {ex.branch} Sem{ex.semester}
              </option>
            ))}
          </select>
          {selectedExam && (
            <div className="flex gap-2">
              <button
                onClick={saveAll}
                className="bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700"
              >
                💾 Save All
              </button>
              <button
                onClick={() => setShowPublishConfirm(true)}
                className="bg-green-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-700"
              >
                🚀 Publish
              </button>
            </div>
          )}
        </div>
      </div>

      {/* exam info & stats */}
      {selectedExam && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            {
              label: "Total Marks",
              value: selectedExam.total_marks,
              color: "text-blue-600",
            },
            {
              label: "Passing Marks",
              value: selectedExam.passing_marks,
              color: "text-yellow-600",
            },
            {
              label: "Students",
              value: students.length,
              color: "text-gray-700",
            },
            { label: "Pass", value: passCount, color: "text-green-600" },
            { label: "Fail", value: failCount, color: "text-red-600" },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-xl shadow p-4 text-center"
            >
              <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
              <p className="text-xs text-gray-500 mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* student table */}
      {selectedExam && (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="px-5 py-4 border-b flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">
              Students – {selectedExam.branch} Semester {selectedExam.semester}
            </h2>
            <span className="text-sm text-gray-500">
              {savedCount} / {students.length} saved
            </span>
          </div>

          {loadingStudents ? (
            <div className="flex justify-center p-10">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <span className="text-4xl">👥</span>
              <p className="mt-2">
                No students found for this branch/semester.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Student
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Enrollment
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Marks / {selectedExam.total_marks}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      %
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Grade
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Result
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {students.map((s, idx) => {
                    const grade = getGrade(
                      s.marks_obtained,
                      selectedExam.total_marks,
                    );
                    const pct =
                      s.marks_obtained !== ""
                        ? (
                            (Number(s.marks_obtained) /
                              selectedExam.total_marks) *
                            100
                          ).toFixed(1)
                        : "";
                    const passing =
                      pct !== "" &&
                      Number(pct) >=
                        (selectedExam.passing_marks /
                          selectedExam.total_marks) *
                          100;
                    return (
                      <tr key={s.student_id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-gray-900">
                            {s.full_name}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {s.enrollment_no}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max={selectedExam.total_marks}
                              value={s.marks_obtained}
                              onChange={(e) =>
                                updateMarks(s.student_id, e.target.value)
                              }
                              placeholder="—"
                              className={`w-24 px-3 py-1.5 border rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500
                                ${s.saveError ? "border-red-400" : s.saved ? "border-green-400 bg-green-50" : "border-gray-300"}`}
                            />
                            {s.saved && (
                              <span className="text-green-500 text-xs">✓</span>
                            )}
                            {s.saveError && (
                              <span className="text-red-500 text-xs">
                                {s.saveError}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {pct ? `${pct}%` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {grade ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-bold ${grade.color}`}
                            >
                              {grade.letter}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {pct !== "" ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold
                              ${passing ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
                            >
                              {passing ? "PASS" : "FAIL"}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => saveOne(s.student_id)}
                            disabled={s.saving || s.marks_obtained === ""}
                            className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-40"
                          >
                            {s.saving ? "…" : "Save"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* footer action bar */}
          {students.length > 0 && (
            <div className="px-5 py-4 border-t bg-gray-50 flex flex-wrap gap-3 items-center justify-between">
              <p className="text-sm text-gray-500">
                {enteredCount} of {students.length} marks entered · {savedCount}{" "}
                saved
              </p>
              <div className="flex gap-3">
                <button
                  onClick={saveAll}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700"
                >
                  💾 Bulk Save All
                </button>
                <button
                  onClick={() => setShowPublishConfirm(true)}
                  className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-green-700"
                >
                  🚀 Publish Results
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedExam && !loadingExams && (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
          <span className="text-5xl">📊</span>
          <p className="mt-3 text-sm">
            Select an exam above to start entering results.
          </p>
        </div>
      )}

      {/* ── Grade Legend ──────────────────────────────────────── */}
      {selectedExam && (
        <div className="bg-white rounded-xl shadow p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Grade Legend
          </h3>
          <div className="flex flex-wrap gap-2">
            {GRADE_SCALE.map((g) => (
              <span
                key={g.letter}
                className={`px-3 py-1 rounded-full text-xs font-semibold ${g.color}`}
              >
                {g.letter} – {g.label} (≥{g.min}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── Publish Confirm Modal ─────────────────────────────── */}
      {showPublishConfirm && selectedExam && (
        <Modal
          title="Publish Results"
          onClose={() => setShowPublishConfirm(false)}
        >
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="font-semibold text-green-800">Ready to publish?</p>
              <p className="text-sm text-green-700 mt-1">
                You are about to publish results for{" "}
                <strong>{selectedExam.exam_name}</strong>. Once published,
                students will be able to view their marks and grades.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xl font-bold text-gray-800">
                  {students.length}
                </p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xl font-bold text-green-700">{passCount}</p>
                <p className="text-xs text-gray-500">Pass</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-xl font-bold text-red-700">{failCount}</p>
                <p className="text-xs text-gray-500">Fail</p>
              </div>
            </div>
            {enteredCount < students.length && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                ⚠️ {students.length - enteredCount} student(s) have no marks
                entered.
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowPublishConfirm(false)}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={publishResults}
                disabled={publishing}
                className="px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60"
              >
                {publishing ? "Publishing…" : "Yes, Publish Now"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
