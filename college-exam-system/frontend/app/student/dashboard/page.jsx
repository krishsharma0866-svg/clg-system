'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { examsAPI, resultsAPI, attendanceAPI, notificationsAPI, authAPI } from '../../../utils/api';
import { getUserFromStorage, requireRole, ROLES } from '../../../utils/auth';

export default function StudentDashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [recentResults, setRecentResults] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const userData = getUserFromStorage();
      setUser(userData);

      // Load profile
      const profileRes = await authAPI.me();
      if (profileRes.data.status === 'success') {
        setProfile(profileRes.data.data.profile);
      }

      // Load upcoming exams, results, notifications, attendance in parallel
      const [examsRes, resultsRes, notifRes, attendanceRes] = await Promise.all([
        examsAPI.getUpcoming(),
        resultsAPI.getAll(),
        notificationsAPI.getAll(true),
        attendanceAPI.getAll()
      ]);

      if (examsRes.data.status === 'success') {
        setUpcomingExams(examsRes.data.data.slice(0, 5));
      }
      if (resultsRes.data.status === 'success') {
        setRecentResults(resultsRes.data.data.slice(0, 5));
      }
      if (notifRes.data.status === 'success') {
        setNotifications(notifRes.data.data.notifications.slice(0, 5));
      }
      if (attendanceRes.data.status === 'success') {
        setAttendance(attendanceRes.data.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-IN', { 
      day: 'numeric', month: 'short', year: 'numeric' 
    });
  };

  const calculateAttendancePercentage = () => {
    if (attendance.length === 0) return 0;
    const present = attendance.filter(a => a.status === 'P').length;
    return Math.round((present / attendance.length) * 100);
  };

  if (loading) {
    return <div className="flex justify-center p-8"><div className="text-gray-500">Loading...</div></div>;
  }

  const attendancePercentage = calculateAttendancePercentage();

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-lg shadow-lg">
        <h1 className="text-3xl font-bold">Welcome, {user?.full_name}!</h1>
        {profile && (
          <div className="mt-2 text-blue-100">
            <span>{profile.enrollment_no}</span>
            <span className="mx-2">|</span>
            <span>{profile.branch} - Semester {profile.semester}</span>
            <span className="mx-2">|</span>
            <span>CGPA: {profile.current_cgpa}</span>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Upcoming Exams</h3>
          <p className="text-3xl font-bold text-blue-600">{upcomingExams.length}</p>
          <Link href="/student/exams" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            View All →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Attendance</h3>
          <p className={`text-3xl font-bold ${attendancePercentage >= 75 ? 'text-green-600' : 'text-red-600'}`}>
            {attendancePercentage}%
          </p>
          <Link href="/student/attendance" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            View Details →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Notifications</h3>
          <p className="text-3xl font-bold text-orange-600">{notifications.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Published Results</h3>
          <p className="text-3xl font-bold text-purple-600">{recentResults.length}</p>
          <Link href="/student/results" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            View All →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Exams */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Upcoming Exams</h2>
          {upcomingExams.length === 0 ? (
            <p className="text-gray-500">No upcoming exams</p>
          ) : (
            <div className="space-y-3">
              {upcomingExams.map((exam) => (
                <div key={exam.exam_id} className="border-b pb-3">
                  <div className="font-medium">{exam.exam_name}</div>
                  <div className="text-sm text-gray-600">
                    {exam.subject_name} | {formatDate(exam.exam_date)} | {exam.start_time}
                  </div>
                  <Link 
                    href={`/student/exam/${exam.exam_id}`}
                    className="text-blue-600 text-sm hover:underline mt-1 inline-block"
                  >
                    Take Exam →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Results */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Results</h2>
          {recentResults.length === 0 ? (
            <p className="text-gray-500">No results available</p>
          ) : (
            <div className="space-y-3">
              {recentResults.map((result) => (
                <div key={result.result_id} className="border-b pb-3">
                  <div className="font-medium">{result.exam_name}</div>
                  <div className="text-sm text-gray-600">
                    {result.subject_name} | Grade: {result.grade_letter}
                  </div>
                  <div className="text-sm">
                    Marks: {result.marks_obtained}/{result.total_marks} 
                    <span className={`ml-2 ${result.pass_fail === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
                      ({result.pass_fail})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link href="/student/results" className="text-blue-600 text-sm hover:underline mt-2 inline-block">
            View All Results →
          </Link>
        </div>
      </div>
    </div>
  );
}
