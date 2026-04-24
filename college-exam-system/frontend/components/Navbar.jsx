'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { authAPI } from '../utils/api';
import { clearAuthData, getUserFromStorage, hasRole, ROLES } from '../utils/auth';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    setUser(getUserFromStorage());
  }, []);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (e) {
      console.log('Logout error:', e);
    }
    clearAuthData();
    router.push('/auth/login');
  };

  const getRoleLabel = (role) => {
    const labels = {
      [ROLES.STUDENT]: 'Student',
      [ROLES.FACULTY]: 'Faculty',
      [ROLES.EXAMINER]: 'Examiner',
      [ROLES.ADMIN]: 'Admin',
      [ROLES.HOD]: 'HOD',
    };
    return labels[role] || role;
  };

  const getNavigationLinks = () => {
    if (!user) return [];

    const role = user.role;
    
    switch (role) {
      case ROLES.STUDENT:
        return [
          { label: 'Dashboard', href: '/student/dashboard' },
          { label: 'Exams', href: '/student/exams' },
          { label: 'Results', href: '/student/results' },
          { label: 'Attendance', href: '/student/attendance' },
          { label: 'Profile', href: '/student/profile' },
        ];
      
      case ROLES.FACULTY:
        return [
          { label: 'Dashboard', href: '/faculty/dashboard' },
          { label: 'Students', href: '/faculty/students' },
          { label: 'Exams', href: '/faculty/exams' },
          { label: 'Questions', href: '/faculty/questions' },
          { label: 'Attendance', href: '/faculty/attendance' },
          { label: 'Results', href: '/faculty/results' },
        ];
      
      case ROLES.EXAMINER:
        return [
          { label: 'Dashboard', href: '/examiner/dashboard' },
          { label: 'Plagiarism', href: '/examiner/plagiarism' },
          { label: 'Reviews', href: '/examiner/reviews' },
          { label: 'Flags', href: '/examiner/flags' },
          { label: 'Reports', href: '/examiner/reports' },
        ];
      
      case ROLES.ADMIN:
        return [
          { label: 'Dashboard', href: '/admin/dashboard' },
          { label: 'Students', href: '/admin/students' },
          { label: 'Faculty', href: '/admin/faculty' },
          { label: 'Subjects', href: '/admin/subjects' },
          { label: 'Exams', href: '/admin/exams' },
          { label: 'Rooms', href: '/admin/rooms' },
          { label: 'Settings', href: '/admin/settings' },
        ];
      
      case ROLES.HOD:
        return [
          { label: 'Dashboard', href: '/hod/dashboard' },
          { label: 'Department', href: '/hod/department' },
          { label: 'Approvals', href: '/hod/approvals' },
        ];
      
      default:
        return [];
    }
  };

  if (!user) return null;

  const navLinks = getNavigationLinks();

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={navLinks[0]?.href || '/'} className="font-bold text-xl">
            College Exam System
          </Link>

          {/* Navigation Links - Desktop */}
          <div className="hidden md:flex items-center space-x-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded text-sm hover:bg-blue-700 ${
                  pathname === link.href ? 'bg-blue-700 font-semibold' : ''
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            <span className="text-sm hidden md:inline">
              {user.full_name} ({getRoleLabel(user.role)})
            </span>
            
            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="md:hidden p-2 rounded hover:bg-blue-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <button
              onClick={handleLogout}
              className="bg-blue-700 px-4 py-2 rounded hover:bg-blue-800 text-sm"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {showMenu && (
          <div className="md:hidden pb-4">
            <div className="text-sm mb-2">{user.full_name} ({getRoleLabel(user.role)})</div>
            <div className="space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setShowMenu(false)}
                  className={`block px-3 py-2 rounded ${
                    pathname === link.href ? 'bg-blue-700 font-semibold' : 'hover:bg-blue-700'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
