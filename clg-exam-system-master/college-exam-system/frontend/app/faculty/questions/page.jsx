'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { subjectsAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function FacultyQuestionsPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject_id: '', question_text: '', question_type: 'MCQ',
    option_a: '', option_b: '', option_c: '', option_d: '',
    correct_answer: 'A', marks: '1', difficulty: 'MEDIUM', topic_tag: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchSubjects();
  }, [router]);

  useEffect(() => {
    if (selectedSubject) fetchQuestions();
  }, [selectedSubject, filterDifficulty]);

  const fetchSubjects = async () => {
    try {
      const res = await subjectsAPI.getAll();
      setSubjects(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch subjects:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchQuestions = async () => {
    try {
      const res = await subjectsAPI.getById(selectedSubject);
      setQuestions(res.data.data?.questions || []);
    } catch (err) {
      console.error('Failed to fetch questions:', err);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await subjectsAPI.create(formData);
      if (res.data.status === 'success') {
        setSuccess('Question added successfully!');
        setShowForm(false);
        fetchQuestions();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add question');
    }
  };

  const filteredQuestions = filterDifficulty === 'all' ? questions : questions.filter(q => q.difficulty === filterDifficulty);

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Question Bank</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage questions for exams</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {showForm ? 'Cancel' : 'Add Question'}
        </button>
      </div>

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">{success}</div>}

      <div className="flex gap-4">
        <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className="input-field max-w-xs">
          <option value="">Select Subject</option>
          {subjects.map(s => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>)}
        </select>
        <select value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} className="input-field max-w-xs">
          <option value="all">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </div>

      {showForm && (
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Add New Question</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject *</label>
                <select name="subject_id" value={formData.subject_id} onChange={handleChange} className="input-field" required>
                  <option value="">Select Subject</option>
                  {subjects.map(s => <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Question Type *</label>
                <select name="question_type" value={formData.question_type} onChange={handleChange} className="input-field" required>
                  <option value="MCQ">MCQ</option>
                  <option value="TRUE-FALSE">True/False</option>
                  <option value="SHORT">Short Answer</option>
                  <option value="LONG">Long Answer</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Question Text *</label>
              <textarea name="question_text" value={formData.question_text} onChange={handleChange} className="input-field min-h-[100px]" required />
            </div>
            {formData.question_type === 'MCQ' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Option A *</label>
                  <input type="text" name="option_a" value={formData.option_a} onChange={handleChange} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Option B *</label>
                  <input type="text" name="option_b" value={formData.option_b} onChange={handleChange} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Option C *</label>
                  <input type="text" name="option_c" value={formData.option_c} onChange={handleChange} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Option D *</label>
                  <input type="text" name="option_d" value={formData.option_d} onChange={handleChange} className="input-field" required />
                </div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Correct Answer *</label>
                <select name="correct_answer" value={formData.correct_answer} onChange={handleChange} className="input-field" required>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Difficulty *</label>
                <select name="difficulty" value={formData.difficulty} onChange={handleChange} className="input-field" required>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Marks</label>
                <input type="number" name="marks" value={formData.marks} onChange={handleChange} className="input-field" min="1" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary">Add Question</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredQuestions.length === 0 ? (
            <p className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No questions found. Select a subject or add new questions.</p>
          ) : (
            filteredQuestions.map(q => (
              <div key={q.question_id} className="px-6 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 dark:text-white">{q.question_text}</p>
                    <div className="flex gap-2 mt-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        q.difficulty === 'EASY' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        q.difficulty === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                        'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}>{q.difficulty}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400">{q.question_type}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">{q.marks} marks</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
