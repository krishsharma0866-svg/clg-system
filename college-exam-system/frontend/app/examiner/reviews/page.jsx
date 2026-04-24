'use client';

import { useEffect, useState } from 'react';
import { examSessionAPI, examsAPI } from '../../../utils/api';

export default function ExaminerReviews() {
  const [submissions, setSubmissions] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterExam, setFilterExam] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [examsRes] = await Promise.all([
        examsAPI.getAll()
      ]);
      
      if (examsRes.data.status === 'success') {
        setExams(examsRes.data.data);
        // Mock submissions data - in real app, fetch from API
        setSubmissions([]);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSubmissions = filterExam === 'all'
    ? submissions
    : submissions.filter(s => s.exam_id === parseInt(filterExam));

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Review Submissions</h1>
        <select
          value={filterExam}
          onChange={(e) => setFilterExam(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2"
        >
          <option value="all">All Exams</option>
          {exams.map(exam => (
            <option key={exam.exam_id} value={exam.exam_id}>
              {exam.exam_name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tab Switches</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            <tr>
              <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                No submissions to review
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
