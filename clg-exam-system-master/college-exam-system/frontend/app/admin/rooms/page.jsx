'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function AdminRoomsPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    room_number: '', block: '', capacity: '', has_projector: false, is_lab: false,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, { push: () => {} })) return;
    fetchRooms();
  }, [router]);

  const fetchRooms = async () => {
    try {
      const res = await adminAPI.getRooms();
      setRooms(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await adminAPI.createRoom(formData);
      if (res.data.status === 'success') {
        setSuccess('Room added successfully!');
        setShowForm(false);
        fetchRooms();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add room');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage Rooms</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Add and manage exam rooms</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {showForm ? 'Cancel' : 'Add Room'}
        </button>
      </div>

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">{success}</div>}

      {showForm && (
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Add New Room</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Room Number *</label>
                <input type="text" name="room_number" value={formData.room_number} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Block *</label>
                <input type="text" name="block" value={formData.block} onChange={handleChange} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacity *</label>
                <input type="number" name="capacity" value={formData.capacity} onChange={handleChange} className="input-field" required />
              </div>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="has_projector" checked={formData.has_projector} onChange={handleChange} />
                <span className="text-sm text-gray-700 dark:text-gray-300">Has Projector</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="is_lab" checked={formData.is_lab} onChange={handleChange} />
                <span className="text-sm text-gray-700 dark:text-gray-300">Is Lab</span>
              </label>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary">Add Room</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rooms.length === 0 ? (
          <div className="card p-12 text-center col-span-full">
            <p className="text-gray-500 dark:text-gray-400">No rooms found</p>
          </div>
        ) : (
          rooms.map(r => (
            <div key={r.room_id} className="card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{r.room_number}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Block {r.block}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${r.is_available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {r.is_available ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Capacity:</span>
                  <span className="font-medium">{r.capacity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Projector:</span>
                  <span className="font-medium">{r.has_projector ? 'Yes' : 'No'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Lab:</span>
                  <span className="font-medium">{r.is_lab ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
