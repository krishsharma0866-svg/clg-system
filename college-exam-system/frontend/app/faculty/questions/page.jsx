"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import api from "../../../utils/api";
import { subjectsAPI } from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

/* ── constants ────────────────────────────────────────────────── */
const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const TYPES = ["MCQ", "DESCRIPTIVE"];

const diffColor = (d) =>
  ({
    EASY: "bg-green-100 text-green-800",
    MEDIUM: "bg-yellow-100 text-yellow-800",
    HARD: "bg-red-100 text-red-800",
  })[d] || "bg-gray-100 text-gray-800";

const typeColor = (t) =>
  ({
    MCQ: "bg-blue-100 text-blue-800",
    DESCRIPTIVE: "bg-purple-100 text-purple-800",
  })[t] || "bg-gray-100 text-gray-800";

const defaultForm = {
  question_text: "",
  subject_id: "",
  difficulty: "EASY",
  question_type: "MCQ",
  marks: 1,
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_answer: "A",
};

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div
        className={`bg-white rounded-xl shadow-2xl w-full ${wide ? "max-w-3xl" : "max-w-xl"} my-4`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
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

export default function FacultyQuestions() {
  const searchParams = useSearchParams();

  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  /* filters */
  const [filterSubject, setFilterSubject] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [searchText, setSearchText] = useState("");

  /* modals */
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  /* form */
  const [form, setForm] = useState(defaultForm);
  const [formErrors, setFormErrors] = useState({});

  /* ── init ──────────────────────────────────────────────────── */
  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    const sid = searchParams.get("subject_id");
    if (sid && subjects.length > 0) {
      setFilterSubject(sid);
    }
  }, [searchParams, subjects]);

  useEffect(() => {
    if (filterSubject) loadQuestions(filterSubject);
    else setQuestions([]);
  }, [filterSubject]);

  /* ── loaders ────────────────────────────────────────────────── */
  const loadSubjects = async () => {
    try {
      const user = getUserFromStorage();
      const params = user?.user_id ? { faculty_id: user.user_id } : {};
      const res = await subjectsAPI.getAll(params);
      if (res.data?.status === "success") {
        const subs = res.data.data || [];
        setSubjects(subs);
        // auto-select first subject if only one
        if (subs.length === 1) setFilterSubject(String(subs[0].subject_id));
      }
    } catch (err) {
      console.error(err);
      notify("Failed to load subjects", "error");
    } finally {
      setLoading(false);
    }
  };

  const loadQuestions = async (subjectId) => {
    setLoading(true);
    try {
      const res = await api.get("/questions.php", {
        params: { subject_id: subjectId },
      });
      if (res.data?.status === "success") {
        setQuestions(res.data.data || []);
      } else {
        setQuestions([]);
      }
    } catch (err) {
      console.error(err);
      // If 404, just clear
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  /* ── filters ─────────────────────────────────────────────────── */
  const filtered = questions.filter((q) => {
    const diffOk =
      filterDifficulty === "ALL" || q.difficulty === filterDifficulty;
    const typeOk = filterType === "ALL" || q.question_type === filterType;
    const textOk =
      !searchText ||
      q.question_text?.toLowerCase().includes(searchText.toLowerCase());
    return diffOk && typeOk && textOk;
  });

  const countBy = (key, val) => questions.filter((q) => q[key] === val).length;

  /* ── validation ──────────────────────────────────────────────── */
  const validate = (f) => {
    const errs = {};
    if (!f.question_text.trim())
      errs.question_text = "Question text is required";
    if (!f.subject_id) errs.subject_id = "Subject is required";
    if (Number(f.marks) <= 0) errs.marks = "Marks must be > 0";
    if (f.question_type === "MCQ") {
      if (!f.option_a.trim()) errs.option_a = "Option A required";
      if (!f.option_b.trim()) errs.option_b = "Option B required";
      if (!f.option_c.trim()) errs.option_c = "Option C required";
      if (!f.option_d.trim()) errs.option_d = "Option D required";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ── add question ──────────────────────────────────────────── */
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    setSubmitting(true);
    try {
      const payload = { ...form, marks: Number(form.marks) };
      if (form.question_type !== "MCQ") {
        delete payload.option_a;
        delete payload.option_b;
        delete payload.option_c;
        delete payload.option_d;
        delete payload.correct_answer;
      }
      const res = await api.post("/questions.php", payload);
      if (res.data?.status === "success") {
        notify("Question added successfully!");
        setShowAdd(false);
        setForm({ ...defaultForm, subject_id: filterSubject });
        setFormErrors({});
        if (filterSubject) loadQuestions(filterSubject);
      } else {
        notify(res.data?.message || "Failed to add question", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── edit question ─────────────────────────────────────────── */
  const openEdit = (q) => {
    setEditTarget(q);
    setForm({
      question_text: q.question_text || "",
      subject_id: q.subject_id || filterSubject,
      difficulty: q.difficulty || "EASY",
      question_type: q.question_type || "MCQ",
      marks: q.marks || 1,
      option_a: q.option_a || "",
      option_b: q.option_b || "",
      option_c: q.option_c || "",
      option_d: q.option_d || "",
      correct_answer: q.correct_answer || "A",
    });
    setFormErrors({});
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!validate(form) || !editTarget) return;
    setSubmitting(true);
    try {
      const payload = { ...form, marks: Number(form.marks) };
      if (form.question_type !== "MCQ") {
        delete payload.option_a;
        delete payload.option_b;
        delete payload.option_c;
        delete payload.option_d;
        delete payload.correct_answer;
      }
      const res = await api.put(
        `/questions.php?id=${editTarget.question_id}`,
        payload,
      );
      if (res.data?.status === "success") {
        notify("Question updated!");
        setShowEdit(false);
        setEditTarget(null);
        setFormErrors({});
        if (filterSubject) loadQuestions(filterSubject);
      } else {
        notify(res.data?.message || "Failed to update", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── delete question ─────────────────────────────────────────── */
  const handleDelete = async () => {
    if (!delTarget) return;
    setSubmitting(true);
    try {
      const res = await api.delete(
        `/questions.php?id=${delTarget.question_id}`,
      );
      if (res.data?.status === "success") {
        notify("Question deleted");
        setShowDelete(false);
        setDelTarget(null);
        if (filterSubject) loadQuestions(filterSubject);
      } else {
        notify(res.data?.message || "Failed to delete", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── form field helper ────────────────────────────────────────── */
  const fld = useCallback(
    (name) => ({
      name,
      value: form[name],
      onChange: (e) => {
        setForm((p) => ({ ...p, [name]: e.target.value }));
        if (formErrors[name]) setFormErrors((p) => ({ ...p, [name]: "" }));
      },
      className: `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500
      ${formErrors[name] ? "border-red-400" : "border-gray-300"}`,
    }),
    [form, formErrors],
  );

  /* ── question form JSX (reused in add/edit) ──────────────────── */
  const QuestionForm = ({ onSubmit, submitLabel }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* question text */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Question Text *
        </label>
        <textarea
          rows={3}
          placeholder="Enter the question here…"
          {...fld("question_text")}
          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none
            ${formErrors.question_text ? "border-red-400" : "border-gray-300"}`}
        />
        {formErrors.question_text && (
          <p className="text-red-500 text-xs mt-0.5">
            {formErrors.question_text}
          </p>
        )}
      </div>

      {/* row: subject / difficulty / type / marks */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Subject *
          </label>
          <select {...fld("subject_id")}>
            <option value="">Select</option>
            {subjects.map((s) => (
              <option key={s.subject_id} value={s.subject_id}>
                {s.subject_name}
              </option>
            ))}
          </select>
          {formErrors.subject_id && (
            <p className="text-red-500 text-xs mt-0.5">
              {formErrors.subject_id}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Difficulty *
          </label>
          <select {...fld("difficulty")}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Type *
          </label>
          <select {...fld("question_type")}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Marks *
          </label>
          <input type="number" min="1" step="0.5" {...fld("marks")} />
          {formErrors.marks && (
            <p className="text-red-500 text-xs mt-0.5">{formErrors.marks}</p>
          )}
        </div>
      </div>

      {/* MCQ options (conditional) */}
      {form.question_type === "MCQ" && (
        <div className="space-y-3 bg-blue-50 p-4 rounded-xl border border-blue-100">
          <p className="text-xs font-semibold text-blue-700 mb-1">
            MCQ Options
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {["A", "B", "C", "D"].map((opt) => (
              <div key={opt}>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Option {opt} {opt === "A" || opt === "B" ? "*" : ""}
                </label>
                <input
                  type="text"
                  placeholder={`Option ${opt}`}
                  {...fld(`option_${opt.toLowerCase()}`)}
                />
                {formErrors[`option_${opt.toLowerCase()}`] && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors[`option_${opt.toLowerCase()}`]}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Correct Answer *
            </label>
            <select
              {...fld("correct_answer")}
              className="w-full sm:w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {["A", "B", "C", "D"].map((opt) => (
                <option key={opt} value={opt}>
                  Option {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            setShowAdd(false);
            setShowEdit(false);
            setFormErrors({});
          }}
          className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );

  /* ── loading ──────────────────────────────────────────────────── */
  if (loading && subjects.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500">Loading question bank…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-medium
          ${notification.type === "error" ? "bg-red-500" : "bg-green-500"}`}
        >
          {notification.message}
        </div>
      )}

      {/* header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Question Bank</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Manage exam questions per subject
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...defaultForm, subject_id: filterSubject || "" });
            setFormErrors({});
            setShowAdd(true);
          }}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition text-sm"
        >
          + Add Question
        </button>
      </div>

      {/* filters */}
      <div className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Subject *
          </label>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Select Subject --</option>
            {subjects.map((s) => (
              <option key={s.subject_id} value={s.subject_id}>
                {s.subject_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Difficulty
          </label>
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Type
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-48">
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Search
          </label>
          <input
            type="text"
            placeholder="Search question text…"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* difficulty count chips (only when subject selected) */}
      {filterSubject && questions.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {DIFFICULTIES.map((d) => (
            <div
              key={d}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl shadow-sm cursor-pointer border-2 transition
              ${filterDifficulty === d ? "border-blue-500 bg-blue-50" : "border-transparent bg-white"}`}
              onClick={() =>
                setFilterDifficulty((prev) => (prev === d ? "ALL" : d))
              }
            >
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${diffColor(d)}`}
              >
                {d}
              </span>
              <span className="text-sm font-bold text-gray-700">
                {countBy("difficulty", d)}
              </span>
              <span className="text-xs text-gray-400">questions</span>
            </div>
          ))}
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white shadow-sm border-2 border-transparent">
            <span className="text-xs text-gray-400">Total:</span>
            <span className="text-sm font-bold text-gray-700">
              {questions.length}
            </span>
          </div>
        </div>
      )}

      {/* question list */}
      {!filterSubject ? (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
          <span className="text-5xl">❓</span>
          <p className="mt-3 text-sm">
            Select a subject above to view and manage questions.
          </p>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
          <span className="text-5xl">📭</span>
          <p className="mt-3 text-sm">
            No questions found. Try changing filters or add a new question.
          </p>
          <button
            onClick={() => {
              setForm({ ...defaultForm, subject_id: filterSubject });
              setFormErrors({});
              setShowAdd(true);
            }}
            className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            + Add First Question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q, idx) => (
            <div
              key={q.question_id || idx}
              className="bg-white rounded-xl shadow border border-gray-100 p-4 hover:shadow-md transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                {/* number */}
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center mt-0.5">
                  {idx + 1}
                </span>

                {/* body */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 leading-relaxed">
                    {q.question_text}
                  </p>

                  {/* MCQ options preview */}
                  {q.question_type === "MCQ" && (
                    <div className="mt-2 grid grid-cols-2 gap-1">
                      {["A", "B", "C", "D"].map((opt) => {
                        const val = q[`option_${opt.toLowerCase()}`];
                        if (!val) return null;
                        const isCorrect = q.correct_answer === opt;
                        return (
                          <div
                            key={opt}
                            className={`text-xs px-2 py-1 rounded-lg flex items-center gap-1
                            ${isCorrect ? "bg-green-100 text-green-800 font-semibold" : "bg-gray-50 text-gray-600"}`}
                          >
                            <span className="font-bold">{opt}.</span> {val}
                            {isCorrect && (
                              <span className="ml-auto text-green-600">✓</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* badges */}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${diffColor(q.difficulty)}`}
                    >
                      {q.difficulty}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${typeColor(q.question_type)}`}
                    >
                      {q.question_type}
                    </span>
                    <span className="text-xs text-gray-400">
                      {q.marks} {q.marks == 1 ? "mark" : "marks"}
                    </span>
                  </div>
                </div>

                {/* actions */}
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => openEdit(q)}
                    className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => {
                      setDelTarget(q);
                      setShowDelete(true);
                    }}
                    className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-100 font-medium"
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          <p className="text-xs text-gray-400 text-center pt-2">
            Showing {filtered.length} of {questions.length} questions
          </p>
        </div>
      )}

      {/* ── ADD MODAL ────────────────────────────────────────────── */}
      {showAdd && (
        <Modal
          title="Add New Question"
          onClose={() => {
            setShowAdd(false);
            setFormErrors({});
          }}
          wide
        >
          <QuestionForm onSubmit={handleAdd} submitLabel="Add Question" />
        </Modal>
      )}

      {/* ── EDIT MODAL ───────────────────────────────────────────── */}
      {showEdit && editTarget && (
        <Modal
          title="Edit Question"
          onClose={() => {
            setShowEdit(false);
            setEditTarget(null);
            setFormErrors({});
          }}
          wide
        >
          <QuestionForm onSubmit={handleEdit} submitLabel="Save Changes" />
        </Modal>
      )}

      {/* ── DELETE CONFIRM ───────────────────────────────────────── */}
      {showDelete && delTarget && (
        <Modal
          title="Delete Question"
          onClose={() => {
            setShowDelete(false);
            setDelTarget(null);
          }}
        >
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="font-semibold text-red-800">
                Delete this question?
              </p>
              <p className="text-sm text-red-600 mt-1 line-clamp-3">
                {delTarget.question_text}
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDelete(false);
                  setDelTarget(null);
                }}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? "Deleting…" : "Yes, Delete"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
