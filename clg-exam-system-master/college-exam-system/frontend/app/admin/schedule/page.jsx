'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { examsAPI, subjectsAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function AdminSchedulePage() {
  const router = useRouter();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    exam_name: '', subject_id: '', branch: 'CSE', semester: '5', section: 'A',
    exam_type: 'MCQ', exam_date: '', start_time: '', end_time: '',
    total_marks: '100', passing_marks: '40', duration_minutes: '60', negative_marking: '0',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, { push: () => {} })) return;
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      const [examsRes, subjectsRes] = await Promise.all([
        examsAPI.getAll(),
        subjectsAPI.getAll(),
      ]);
      setExams(examsRes.data.data || []);
      setSubjects(subjectsRes.data.data || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await examsAPI.create(formData);
      if (res.data.status === 'success') {
        setSuccess('Exam scheduled successfully!');
        setShowForm(false);
        fetchData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule exam');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Exam Schedule</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Schedule and manage exam timetables</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {showForm ? 'Cancel' : 'Schedule Exam'}
        </button>
      </div>

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">{success}</div>}

      {showForm && (
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Schedule New Exam</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam Name *</label>
              <input type="text" name="exam_name" value={formData.exam_name} onChange={handleChange} className="input-field" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject *</label>
                <select name="subject_id" value={formData.subject_id} onChange={handleChange} className="input-field" required>
                  <option value="">Select Subject</option>
                  {subjects.map(s => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam Type *</label>
                <select name="exam_type" value={formData.exam_type} onChange={handleChange} className="input-field" required>
                  <option value="MCQ">MCQ</option>
                  <option value="DESCRIPTIVE">Descriptive</option>
                  <option value="MIXED">Mixed</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Branch *</label>
                <input type="text" name="branch" value={formData.branch} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Semester *</label>
                <select name="semester" value={formData.semester} onChange={handleChange} className="input-field" required>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Section</label>
                <input type="text" name="section" value={formData.section} onChange={handleChange} className="input-field" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                <input type="date" name="exam_date" value={formData.exam_date} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time *</label>
                <input type="time" name="start_time" value={formData.start_time} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Time *</label>
                <input type="time" name="end_time" value={formData.end_time} onChange={handleChange} className="input-field" required />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary">Schedule Exam</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Exam</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Branch/Sem</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date & Time</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {exams.length === 0 ? (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No exams scheduled</td></tr>
            ) : (
              exams.map(exam => (
                <tr key={exam.exam_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{exam.exam_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.subject_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.branch} / Sem {exam.semester}</td>
                  <td className="px-4 py-3">
                    <p className="text-gray-700 dark:text-gray-300">{exam.exam_date}</p>
                    <p className="text-sm text-gray-500">{exam.start_time} - {exam.end_time}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      exam.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                      exam.status === 'ONGOING' ? 'bg-green-100 text-green-800' :
                      exam.status === 'COMPLETED' ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>{exam.status}</span>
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
