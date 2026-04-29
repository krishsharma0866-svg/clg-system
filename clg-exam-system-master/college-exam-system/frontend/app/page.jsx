'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getUserFromStorage, ROLES, getRoleRedirectPath } from '../utils/auth';

export default function HomePage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(getUserFromStorage());
  }, []);

  const roles = [
    {
      role: 'Student',
      description: 'Access exams, view results, track attendance, and monitor your academic progress',
      icon: (
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
        </svg>
      ),
      gradient: 'from-sky-500 to-cyan-400',
      shadow: 'shadow-sky-500/20',
      bgLight: 'bg-sky-50 dark:bg-sky-950/50',
      borderLight: 'border-sky-200 dark:border-sky-800',
      textColor: 'text-sky-600 dark:text-sky-400',
      loginPath: '/auth/login?role=STUDENT',
      registerPath: '/auth/register?role=STUDENT',
    },
    {
      role: 'Faculty',
      description: 'Create exams, manage questions, grade papers, and track student performance',
      icon: (
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
        </svg>
      ),
      gradient: 'from-violet-500 to-purple-500',
      shadow: 'shadow-violet-500/20',
      bgLight: 'bg-violet-50 dark:bg-violet-950/50',
      borderLight: 'border-violet-200 dark:border-violet-800',
      textColor: 'text-violet-600 dark:text-violet-400',
      loginPath: '/auth/login?role=FACULTY',
      registerPath: '/auth/register?role=FACULTY',
    },
    {
      role: 'Examiner',
      description: 'Create and submit exams for HOD approval, conduct exams, and manage question papers',
      icon: (
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
        </svg>
      ),
      gradient: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20',
      bgLight: 'bg-amber-50 dark:bg-amber-950/50',
      borderLight: 'border-amber-200 dark:border-amber-800',
      textColor: 'text-amber-600 dark:text-amber-400',
      loginPath: '/auth/login?role=EXAMINER',
      registerPath: '/auth/register?role=EXAMINER',
    },
    {
      role: 'HOD',
      description: 'Approve/reject exams, oversee department analytics, and manage faculty',
      icon: (
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      ),
      gradient: 'from-emerald-500 to-green-500',
      shadow: 'shadow-emerald-500/20',
      bgLight: 'bg-emerald-50 dark:bg-emerald-950/50',
      borderLight: 'border-emerald-200 dark:border-emerald-800',
      textColor: 'text-emerald-600 dark:text-emerald-400',
      loginPath: '/auth/login?role=HOD',
      registerPath: '/auth/register?role=HOD',
    },
    {
      role: 'Admin',
      description: 'Full system access for managing users, exams, rooms, and reports',
      icon: (
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
        </svg>
      ),
      gradient: 'from-rose-500 to-pink-500',
      shadow: 'shadow-rose-500/20',
      bgLight: 'bg-rose-50 dark:bg-rose-950/50',
      borderLight: 'border-rose-200 dark:border-rose-800',
      textColor: 'text-rose-600 dark:text-rose-400',
      loginPath: '/auth/login?role=ADMIN',
      registerPath: '/auth/register?role=ADMIN',
    },
  ];

  const features = [
    {
      title: 'Secure Exams',
      description: 'Tab-switch detection, IP tracking, and anti-plagiarism measures',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      ),
      color: 'text-sky-600 dark:text-sky-400',
      bg: 'bg-sky-100 dark:bg-sky-900/30',
    },
    {
      title: 'Real-time Analytics',
      description: 'Track performance metrics and exam analytics in real-time',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      ),
      color: 'text-violet-600 dark:text-violet-400',
      bg: 'bg-violet-100 dark:bg-violet-900/30',
    },
    {
      title: 'Automated Grading',
      description: 'Instant MCQ grading with support for descriptive answers',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
        </svg>
      ),
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    },
    {
      title: 'Exam Approval Workflow',
      description: 'Examiner submits → HOD approves → Students see exam',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
        </svg>
      ),
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-900/30',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-300">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-700 via-violet-600 to-fuchsia-600 animate-gradient opacity-95" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.08%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-20" />
        
        {/* Floating orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-fuchsia-400/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        
        <div className="relative container mx-auto px-4 py-28 md:py-36">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 backdrop-blur-sm rounded-full text-white/90 text-sm mb-10 animate-fade-in border border-white/20">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              Platform is live and ready
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-white mb-6 animate-slide-up tracking-tight leading-tight">
              College Examination
              <span className="block mt-3 bg-gradient-to-r from-amber-200 via-yellow-200 to-pink-200 bg-clip-text text-transparent">
                Management System
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-white/80 mb-12 max-w-2xl mx-auto animate-slide-up font-light leading-relaxed" style={{ animationDelay: '0.1s' }}>
              A comprehensive platform for managing examinations, results, and academic performance with advanced security features
            </p>
            
            {user ? (
              <div className="space-y-5 animate-scale-in">
                <div className="inline-flex items-center gap-3 px-7 py-4 bg-white/15 backdrop-blur-sm rounded-full text-white border border-white/20">
                  <div className="w-11 h-11 bg-white/25 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <span className="font-semibold text-lg">Welcome back, {user.full_name}!</span>
                </div>
                <div>
                  <Link href={getRoleRedirectPath(user.role)} className="inline-flex items-center gap-2 px-9 py-4 bg-white text-violet-700 font-bold rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 text-lg">
                    Go to Dashboard
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 justify-center animate-scale-in">
                <Link href="/auth/login" className="inline-flex items-center justify-center gap-2 px-9 py-4 bg-white text-violet-700 font-bold rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 text-lg">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                  Sign In
                </Link>
                <Link href="/auth/register" className="inline-flex items-center justify-center gap-2 px-9 py-4 bg-white/10 backdrop-blur-sm text-white font-bold rounded-xl border-2 border-white/30 hover:bg-white/20 hover:-translate-y-1 transition-all duration-300 text-lg">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
                  </svg>
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-gray-50 dark:from-gray-950" />
      </section>

      {/* Roles Section */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center mb-18">
            <span className="inline-block px-5 py-2 bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 text-sm font-semibold rounded-full mb-5">
              Choose Your Role
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white mb-5 tracking-tight">
              Get Started with the Platform
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Select your role to access personalized dashboards and features
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {roles.map((roleItem, index) => (
              <div key={roleItem.role} className="card group hover:-translate-y-3 transition-all duration-300 overflow-hidden" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className={`h-2 bg-gradient-to-r ${roleItem.gradient}`} />
                <div className="p-6">
                  <div className={`w-16 h-16 mx-auto mb-5 rounded-2xl ${roleItem.bgLight} ${roleItem.borderLight} border flex items-center justify-center ${roleItem.textColor} group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg ${roleItem.shadow}`}>
                    {roleItem.icon}
                  </div>
                  <h3 className="text-xl font-bold text-center mb-2 text-gray-900 dark:text-white">
                    {roleItem.role}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-center text-sm mb-6 line-clamp-2 leading-relaxed">
                    {roleItem.description}
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <Link href={roleItem.loginPath} className={`text-center text-sm py-3 font-medium rounded-xl text-white bg-gradient-to-r ${roleItem.gradient} shadow-lg ${roleItem.shadow} hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 active:scale-95`}>
                      Login
                    </Link>
                    <Link href={roleItem.registerPath} className="btn-secondary text-center text-sm py-3">
                      Register
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 bg-white dark:bg-gray-900 transition-colors duration-300">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center mb-18">
            <span className="inline-block px-5 py-2 bg-fuchsia-100 dark:bg-fuchsia-900/30 text-fuchsia-700 dark:text-fuchsia-400 text-sm font-semibold rounded-full mb-5">
              Features
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white mb-5 tracking-tight">
              Everything You Need
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Powerful tools for seamless examination management
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={feature.title} className="stat-card group">
                <div className={`w-16 h-16 rounded-2xl ${feature.bg} ${feature.color} flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Approval Workflow Section */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-18">
            <span className="inline-block px-5 py-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-sm font-semibold rounded-full mb-5">
              Workflow
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white mb-5 tracking-tight">
              Exam Approval Process
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Streamlined workflow ensuring quality control
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10">
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-violet-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">1. Examiner Creates</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">Examiner designs exam and submits for approval</p>
            </div>
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-xl shadow-amber-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">2. HOD Reviews</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">HOD approves or rejects with feedback</p>
            </div>
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center text-white shadow-xl shadow-emerald-500/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">3. Students See</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">Approved exams become visible to students</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="card-glass p-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600/5 via-fuchsia-600/5 to-rose-600/5 dark:from-violet-600/10 dark:via-fuchsia-600/10 dark:to-rose-600/10" />
            <div className="relative">
              <h2 className="text-4xl md:text-5xl font-black mb-5 text-gray-900 dark:text-white tracking-tight">
                Ready to Get Started?
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-10 max-w-xl mx-auto leading-relaxed">
                Join thousands of students and faculty using our platform
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/auth/register" className="btn-primary text-lg px-10 py-4">
                  Create Free Account
                </Link>
                <Link href="/auth/login" className="btn-secondary text-lg px-10 py-4">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 py-14 transition-colors duration-300">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-10 mb-10">
            <div>
              <h3 className="text-xl font-bold gradient-text mb-4">College Exam System</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                A comprehensive platform for managing examinations, results, and academic performance.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white mb-4">Quick Links</h4>
              <ul className="space-y-3 text-sm">
                <li><Link href="/auth/login" className="text-gray-600 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Login</Link></li>
                <li><Link href="/auth/register" className="text-gray-600 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Register</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white mb-4">Support</h4>
              <ul className="space-y-3 text-sm">
                <li><span className="text-gray-600 dark:text-gray-400">Documentation</span></li>
                <li><span className="text-gray-600 dark:text-gray-400">Contact Admin</span></li>
              </ul>
            </div>
          </div>
          <div className="pt-10 border-t border-gray-200 dark:border-gray-800 text-center">
            <p className="text-gray-500 dark:text-gray-500 text-sm">
              &copy; 2026 College Examination System. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
