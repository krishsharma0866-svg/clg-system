'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { resultsAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSemester, setFilterSemester] = useState('all');

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      const res = await resultsAPI.getAll();
      if (res.data.status === 'success') {
        setResults(res.data.data || []);
      }
    } catch (error) {
      console.error('Failed to load results:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredResults = filterSemester === 'all' ? results : results.filter(r => r.semester === parseInt(filterSemester));

  if (loading) return <div className="flex justify-center p-8"><div className="text-gray-500 dark:text-gray-400">Loading...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Results</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View your exam results and grades</p>
      </div>

      <div>
        <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} className="input-field max-w-xs">
          <option value="all">All Semesters</option>
          {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Exam</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Marks</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Grade</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredResults.length === 0 ? (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No results found</td></tr>
            ) : (
              filteredResults.map(r => (
                <tr key={r.result_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{r.exam_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.subject_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.marks_obtained}/{r.total_marks}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-lg text-gray-900 dark:text-white">{r.grade_letter}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      r.pass_fail === 'PASS' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}>{r.pass_fail}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
