'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { plagiarismAPI, adminAPI } from '../../../utils/api';

export default function ExaminerDashboard() {
  const [stats, setStats] = useState({
    pendingReviews: 0,
    plagiarismCases: 0,
    examsConducted: 0,
    reportsGenerated: 0
  });
  const [plagiarismCases, setPlagiarismCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      // Load plagiarism reports
      const plagRes = await plagiarismAPI.getReports();
      if (plagRes.data.status === 'success') {
        const cases = plagRes.data.data;
        setPlagiarismCases(cases.slice(0, 5));
        setStats(prev => ({
          ...prev,
          plagiarismCases: cases.filter(c => c.status === 'FLAGGED').length,
          pendingReviews: cases.filter(c => c.status === 'PENDING').length
        }));
      }

      // Load exam stats
      const adminRes = await adminAPI.getDashboard();
      if (adminRes.data.status === 'success') {
        setStats(prev => ({
          ...prev,
          examsConducted: adminRes.data.data.total_exams || 0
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
      <h1 className="text-3xl font-bold">Examiner Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Pending Reviews</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.pendingReviews}</p>
          <Link href="/examiner/reviews" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Review Now →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Plagiarism Cases</h3>
          <p className="text-3xl font-bold text-red-600">{stats.plagiarismCases}</p>
          <Link href="/examiner/plagiarism" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            View Cases →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Exams Conducted</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.examsConducted}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Reports Generated</h3>
          <p className="text-3xl font-bold text-green-600">{stats.reportsGenerated}</p>
          <Link href="/examiner/reports" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Generate Report →
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Link href="/examiner/plagiarism" className="bg-blue-50 border border-blue-200 p-4 rounded-lg hover:bg-blue-100 text-center">
            <div className="text-2xl mb-2">🔍</div>
            <div className="font-medium">Check Plagiarism</div>
          </Link>
          <Link href="/examiner/reviews" className="bg-green-50 border border-green-200 p-4 rounded-lg hover:bg-green-100 text-center">
            <div className="text-2xl mb-2">📝</div>
            <div className="font-medium">Review Submissions</div>
          </Link>
          <Link href="/examiner/flags" className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg hover:bg-yellow-100 text-center">
            <div className="text-2xl mb-2">⚠️</div>
            <div className="font-medium">Manage Flags</div>
          </Link>
          <Link href="/examiner/reports" className="bg-purple-50 border border-purple-200 p-4 rounded-lg hover:bg-purple-100 text-center">
            <div className="text-2xl mb-2">📊</div>
            <div className="font-medium">Generate Reports</div>
          </Link>
        </div>
      </div>

      {/* Recent Plagiarism Cases */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Recent Plagiarism Cases</h2>
          <Link href="/examiner/plagiarism" className="text-blue-600 hover:underline text-sm">
            View All →
          </Link>
        </div>
        {plagiarismCases.length === 0 ? (
          <p className="text-gray-500">No plagiarism cases found</p>
        ) : (
          <div className="space-y-3">
            {plagiarismCases.map((caseItem) => (
              <div key={caseItem.report_id} className="border-b pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">Report #{caseItem.report_id}</div>
                    <div className="text-sm text-gray-600">
                      Similarity: {caseItem.similarity_score?.toFixed(1)}%
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-semibold rounded ${
                    caseItem.status === 'FLAGGED' ? 'bg-red-100 text-red-800' :
                    caseItem.status === 'CLEARED' ? 'bg-green-100 text-green-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {caseItem.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
