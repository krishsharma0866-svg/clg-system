"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { examsAPI } from "../../../utils/api";
import { requireAuth, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function HODApprovalsPage() {
  const router = useRouter();
  const { triggerRefresh } = useRefresh();
  const [pendingExams, setPendingExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchPendingExams();

    // Poll every 10 seconds for new exam submissions
    pollRef.current = setInterval(fetchPendingExams, 10000);
    return () => clearInterval(pollRef.current);
  }, [router]);

  const fetchPendingExams = async () => {
    try {
      const response = await examsAPI.getPendingApproval();
      setPendingExams(response.data.data || []);
    } catch (err) {
      console.error("Failed to fetch pending exams:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (examId) => {
    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      const response = await examsAPI.approveExam({
        exam_id: examId,
        remarks: "Approved by HOD",
      });
      if (response.data.status === "success") {
        setSuccess("Exam approved and forwarded to students!");
        triggerRefresh();
        fetchPendingExams();
        setSelectedExam(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve exam");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setError("Please provide a reason for rejection");
      return;
    }
    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      const response = await examsAPI.rejectExam({
        exam_id: selectedExam.exam_id,
        reason: rejectReason,
      });
      if (response.data.status === "success") {
        setSuccess("Exam rejected. Examiner has been notified.");
        triggerRefresh();
        setShowRejectModal(false);
        setRejectReason("");
        setSelectedExam(null);
        fetchPendingExams();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject exam");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin h-10 w-10 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Exam Approvals
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Review and approve/reject exams submitted by examiners
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      <div className="card p-4 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <div className="flex items-center gap-3">
          <svg
            className="w-6 h-6 text-blue-600 dark:text-blue-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="font-medium text-blue-800 dark:text-blue-300">
              Approval Workflow
            </p>
            <p className="text-sm text-blue-600 dark:text-blue-400">
              Exams submitted by examiners require your approval before being
              visible to students. Rejected exams will NOT be forwarded to
              anyone.
            </p>
          </div>
        </div>
      </div>

      {pendingExams.length === 0 ? (
        <div className="card p-12 text-center">
          <svg
            className="w-16 h-16 mx-auto text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Pending Exams
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            All exams have been reviewed. New submissions will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pendingExams.map((exam) => (
            <div
              key={exam.exam_id}
              className="card p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {exam.exam_name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {exam.subject_code} - {exam.subject_name}
                  </p>
                </div>
                <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 text-xs font-medium rounded-full">
                  Pending
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Examiner:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.examiner_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Branch/Semester:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.branch} / Sem {exam.semester}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Date:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.exam_date}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Time:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.start_time} - {exam.end_time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Type:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.exam_type}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Marks:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.total_marks} (Pass: {exam.passing_marks})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Duration:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.duration_minutes} minutes
                  </span>
                </div>
                {exam.room_number && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">
                      Room:
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {exam.room_number}, {exam.block}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => handleApprove(exam.exam_id)}
                  disabled={actionLoading}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Processing..." : "Approve"}
                </button>
                <button
                  onClick={() => {
                    setSelectedExam(exam);
                    setShowRejectModal(true);
                  }}
                  disabled={actionLoading}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showRejectModal && selectedExam && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-600 dark:text-red-400"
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
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Reject Exam
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You are rejecting <strong>{selectedExam.exam_name}</strong>. This
              exam will NOT be forwarded to students. The examiner will be
              notified with your reason.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reason for Rejection *
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="input-field min-h-[100px]"
                placeholder="Provide a reason for rejection..."
                required
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleReject}
                disabled={actionLoading || !rejectReason.trim()}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {actionLoading ? "Processing..." : "Confirm Rejection"}
              </button>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason("");
                  setSelectedExam(null);
                }}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
