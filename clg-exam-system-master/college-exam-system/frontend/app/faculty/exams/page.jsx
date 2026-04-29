'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { examsAPI, subjectsAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function FacultyExamsPage() {
  const router = useRouter();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    exam_name: '', subject_id: '', branch: 'CSE', semester: '5', section: 'A',
    exam_type: 'MCQ', exam_date: '', start_time: '', end_time: '',
    room_id: '', total_marks: '100', passing_marks: '40', duration_minutes: '60', negative_marking: '0',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!requireAuth(router)) return;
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
      const response = await examsAPI.create(formData);
      if (response.data.status === 'success') {
        setSuccess('Exam scheduled successfully!');
        setShowForm(false);
        fetchData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create exam');
    }
  };

  const filteredExams = filter === 'all' ? exams : exams.filter(e => e.status === filter);

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage Exams</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Create and schedule examinations</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {showForm ? 'Cancel' : 'Create Exam'}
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
              <input type="text" name="exam_name" value={formData.exam_name} onChange={handleChange} className="input-field" placeholder="e.g., DBMS Mid Term" required />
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
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam Date *</label>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Total Marks</label>
                <input type="number" name="total_marks" value={formData.total_marks} onChange={handleChange} className="input-field" min="1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Passing Marks</label>
                <input type="number" name="passing_marks" value={formData.passing_marks} onChange={handleChange} className="input-field" min="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Duration (min)</label>
                <input type="number" name="duration_minutes" value={formData.duration_minutes} onChange={handleChange} className="input-field" min="1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Negative Marking</label>
                <input type="number" step="0.25" name="negative_marking" value={formData.negative_marking} onChange={handleChange} className="input-field" min="0" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary">Schedule Exam</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="flex gap-2">
        {['all', 'SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            {f === 'all' ? 'All' : f}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Exam</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Branch/Sem</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date & Time</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredExams.length === 0 ? (
              <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No exams found</td></tr>
            ) : (
              filteredExams.map(exam => (
                <tr key={exam.exam_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 dark:text-white">{exam.exam_name}</p>
                    <p className="text-sm text-gray-500">{exam.exam_type}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.subject_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.branch} / Sem {exam.semester}</td>
                  <td className="px-4 py-3">
                    <p className="text-gray-700 dark:text-gray-300">{exam.exam_date}</p>
                    <p className="text-sm text-gray-500">{exam.start_time} - {exam.end_time}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      exam.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                      exam.status === 'ONGOING' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                      exam.status === 'COMPLETED' ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}>{exam.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/faculty/questions?exam_id=${exam.exam_id}`} className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm">Generate Paper</Link>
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
