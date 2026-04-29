'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { examsAPI, examSessionAPI } from '../../../../utils/api';
import { createExamLockdown } from '../../../../utils/examLockdown';

export default function ExamInterface() {
  const params = useParams();
  const router = useRouter();
  const examId = params.id;

  const [examData, setExamData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [lockdown, setLockdown] = useState(null);

  useEffect(() => {
    loadExam();
    return () => { if (lockdown) lockdown.disable(); };
  }, [examId]);

  useEffect(() => {
    if (!examData || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examData, timeLeft]);

  const loadExam = async () => {
    try {
      const response = await examsAPI.getQuestions(examId);
      if (response.data.status === 'success') {
        setExamData(response.data.data);
        setTimeLeft(response.data.data.exam.duration_minutes * 60);
        
        const newLockdown = createExamLockdown({
          onTabSwitch: handleTabSwitch,
          onFullscreenExit: handleFullscreenExit,
        });
        await newLockdown.enable();
        setLockdown(newLockdown);
      }
    } catch (error) {
      console.error('Failed to load exam:', error);
      alert('Failed to load exam');
      router.push('/student/exams');
    } finally {
      setLoading(false);
    }
  };

  const handleTabSwitch = async (count) => {
    if (examData?.attempt_id) {
      try {
        await examSessionAPI.logTabSwitch({ attempt_id: examData.attempt_id });
        if (count > 3) {
          alert('Exam has been flagged due to excessive tab switches');
        }
      } catch (e) {}
    }
  };

  const handleFullscreenExit = () => {
    alert('Please stay in fullscreen mode during the exam');
  };

  const handleAnswerSelect = async (questionId, option) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    try {
      await examSessionAPI.saveAnswer({
        attempt_id: examData.attempt_id,
        question_id: questionId,
        selected_option: option,
        time_spent: 0,
      });
    } catch (e) {}
  };

  const handleToggleFlag = (questionId) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmit = async () => {
    if (!confirm('Are you sure you want to submit the exam?')) return;

    setSubmitting(true);
    try {
      await examSessionAPI.submit({
        attempt_id: examData.attempt_id,
        answers: Object.entries(answers).map(([qId, opt]) => ({
          question_id: parseInt(qId),
          selected_option: opt,
        })),
      });
      alert('Exam submitted successfully');
      router.push('/student/results');
    } catch (error) {
      alert('Failed to submit exam');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (lockdown) lockdown.disable();
    setSubmitting(true);
    try {
      await examSessionAPI.autoSubmit(examData.attempt_id);
      alert('Time expired. Exam auto-submitted.');
      router.push('/student/results');
    } catch (e) {
      alert('Auto-submit failed');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen text-gray-900 dark:text-white">Loading exam...</div>;
  }

  if (!examData) {
    return <div className="text-center p-8 text-gray-900 dark:text-white">Exam not found</div>;
  }

  const question = examData.questions[currentQuestion];

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 shadow fixed top-0 left-0 right-0 z-10">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="font-bold text-gray-900 dark:text-white">{examData.exam.exam_name}</h1>
          <div className="flex items-center gap-4">
            <span className={`font-mono text-xl ${timeLeft < 300 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
              {formatTime(timeLeft)}
            </span>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 pt-20 pb-4">
        <div className="flex gap-2 flex-wrap">
          {examData.questions.map((q, idx) => (
            <button
              key={q.question_id}
              onClick={() => setCurrentQuestion(idx)}
              className={`w-10 h-10 rounded ${
                idx === currentQuestion
                  ? 'bg-blue-600 text-white'
                  : answers[q.question_id]
                  ? flagged[q.question_id]
                    ? 'bg-yellow-500 text-white'
                    : 'bg-green-500 text-white'
                  : flagged[q.question_id]
                  ? 'bg-yellow-400 text-gray-900'
                  : 'bg-gray-300 dark:bg-gray-700 text-gray-900 dark:text-white'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="mb-4 flex justify-between items-start">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Question {currentQuestion + 1}</span>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">({question.marks_allotted} marks)</span>
            </div>
            <button
              onClick={() => handleToggleFlag(question.question_id)}
              className={`px-3 py-1 rounded border ${
                flagged[question.question_id]
                  ? 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-400 text-yellow-700 dark:text-yellow-400'
                  : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
              }`}
            >
              {flagged[question.question_id] ? 'Flagged' : 'Flag for review'}
            </button>
          </div>

          <p className="text-lg mb-6 text-gray-900 dark:text-white">{question.question_text}</p>

          <div className="space-y-3">
            {['A', 'B', 'C', 'D'].map((opt) => (
              <div
                key={opt}
                onClick={() => handleAnswerSelect(question.question_id, opt)}
                className={`p-4 border rounded-lg cursor-pointer ${
                  answers[question.question_id] === opt
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-700'
                }`}
              >
                <span className="font-semibold mr-2 text-gray-900 dark:text-white">{opt}.</span>
                <span className="text-gray-700 dark:text-gray-300">{question.options[opt]}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-between">
            <button
              onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestion === 0}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 text-gray-900 dark:text-white"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentQuestion((prev) => Math.min(examData.questions.length - 1, prev + 1))}
              disabled={currentQuestion === examData.questions.length - 1}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
