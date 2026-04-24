'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { examsAPI, subjectsAPI, studentsAPI } from '../../../utils/api';

export default function FacultyDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    mySubjects: 0,
    scheduledExams: 0,
    pendingResults: 0
  });
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [examsRes] = await Promise.all([
        examsAPI.getAll()
      ]);

      if (examsRes.data.status === 'success') {
        const allExams = examsRes.data.data;
        setExams(allExams.slice(0, 5));
        setStats(prev => ({
          ...prev,
          scheduledExams: allExams.filter(e => e.status === 'SCHEDULED').length
        }));
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Faculty Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">My Subjects</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.mySubjects}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Scheduled Exams</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.scheduledExams}</p>
          <Link href="/faculty/exams" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Total Students</h3>
          <p className="text-3xl font-bold text-green-600">{stats.totalStudents}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Pending Results</h3>
          <p className="text-3xl font-bold text-red-600">{stats.pendingResults}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Link href="/faculty/exams" className="bg-blue-50 border border-blue-200 p-4 rounded-lg hover:bg-blue-100 text-center">
            <div className="text-2xl mb-2">📝</div>
            <div className="font-medium">Create Exam</div>
          </Link>
          <Link href="/faculty/questions" className="bg-green-50 border border-green-200 p-4 rounded-lg hover:bg-green-100 text-center">
            <div className="text-2xl mb-2">❓</div>
            <div className="font-medium">Add Questions</div>
          </Link>
          <Link href="/faculty/attendance" className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg hover:bg-yellow-100 text-center">
            <div className="text-2xl mb-2">✓</div>
            <div className="font-medium">Mark Attendance</div>
          </Link>
          <Link href="/faculty/results" className="bg-purple-50 border border-purple-200 p-4 rounded-lg hover:bg-purple-100 text-center">
            <div className="text-2xl mb-2">📊</div>
            <div className="font-medium">View Results</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
