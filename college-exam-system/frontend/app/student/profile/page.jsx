'use client';

import { useEffect, useState } from 'react';
import { authAPI } from '../../../utils/api';

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await authAPI.me();
      if (response.data.status === 'success') {
        setProfile(response.data.data.profile);
        setFormData(response.data.data.profile);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await authAPI.updateProfile(formData);
      if (response.data.status === 'success') {
        setProfile(response.data.data.profile);
        setEditing(false);
        alert('Profile updated successfully');
      }
    } catch (error) {
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">My Profile</h1>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={() => {
                setEditing(false);
                setFormData(profile);
              }}
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Personal Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            {editing ? (
              <input
                type="text"
                name="full_name"
                value={formData.full_name || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            ) : (
              <p className="text-gray-900">{profile.full_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <p className="text-gray-900">{profile.email}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            {editing ? (
              <input
                type="tel"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            ) : (
              <p className="text-gray-900">{profile.phone || '-'}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Enrollment No</label>
            <p className="text-gray-900">{profile.enrollment_no}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Academic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
            <p className="text-gray-900">{profile.branch}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
            <p className="text-gray-900">Semester {profile.semester}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Batch Year</label>
            <p className="text-gray-900">{profile.batch_year}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current CGPA</label>
            <p className="text-2xl font-bold text-blue-600">{profile.current_cgpa}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Guardian Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Name</label>
            {editing ? (
              <input
                type="text"
                name="guardian_name"
                value={formData.guardian_name || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            ) : (
              <p className="text-gray-900">{profile.guardian_name || '-'}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
            {editing ? (
              <input
                type="tel"
                name="guardian_phone"
                value={formData.guardian_phone || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            ) : (
              <p className="text-gray-900">{profile.guardian_phone || '-'}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
