'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { plagiarismAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function FacultyPlagiarismPage() {
  const router = useRouter();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchReports();
  }, [router]);

  const fetchReports = async () => {
    try {
      const res = await plagiarismAPI.getReports();
      setReports(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await plagiarismAPI.upload(formData);
      if (res.data.status === 'success') {
        fetchReports();
        setFile(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Plagiarism Check</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Check document similarity and plagiarism</p>
      </div>

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">{error}</div>}

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Upload Document</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select File</label>
            <input type="file" onChange={(e) => setFile(e.target.files[0])} className="input-field" accept=".pdf,.doc,.docx,.txt" />
          </div>
          <button type="submit" disabled={uploading || !file} className="btn-primary disabled:opacity-50">
            {uploading ? 'Uploading...' : 'Check Plagiarism'}
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Plagiarism Reports</h2>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Document</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Similarity</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {reports.length === 0 ? (
              <tr><td colSpan="4" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No reports found</td></tr>
            ) : (
              reports.map(r => (
                <tr key={r.report_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{r.filename}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div className={`h-2 rounded-full ${r.similarity > 70 ? 'bg-red-600' : r.similarity > 40 ? 'bg-yellow-600' : 'bg-green-600'}`} style={{ width: `${r.similarity}%` }} />
                      </div>
                      <span className="text-sm">{r.similarity}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      r.similarity > 70 ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                      r.similarity > 40 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    }`}>{r.similarity > 70 ? 'High' : r.similarity > 40 ? 'Medium' : 'Low'}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.created_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
