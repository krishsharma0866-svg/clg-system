"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authAPI, studentsAPI } from "../../../utils/api";
import { getUserFromStorage, requireRole, ROLES } from "../../../utils/auth";

/* ─── small helpers ────────────────────────────────────────────────────── */
function Field({ label, value, children }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {label}
      </label>
      {children || (
        <p className="text-sm font-medium text-gray-900">
          {value || <span className="text-gray-400 italic">Not set</span>}
        </p>
      )}
    </div>
  );
}

function SectionCard({ title, icon, children, action }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/60">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <h2 className="text-base font-bold text-gray-800">{title}</h2>
        </div>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function Toast({ message, type }) {
  if (!message) return null;
  const styles = {
    success: "bg-green-50 border-green-200 text-green-700",
    error: "bg-red-50 border-red-200 text-red-700",
    info: "bg-blue-50 border-blue-200 text-blue-700",
  };
  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-5 py-3 rounded-xl border shadow-lg text-sm font-medium ${styles[type] || styles.info} animate-in fade-in slide-in-from-bottom-4`}
    >
      <span>{type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️"}</span>
      {message}
    </div>
  );
}

/* ─── Initials avatar ─────────────────────────────────────────────────── */
function Avatar({ name, size = "lg" }) {
  const initials = (name || "??")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const sizeMap = { lg: "w-20 h-20 text-2xl", sm: "w-10 h-10 text-sm" };
  return (
    <div
      className={`${sizeMap[size]} rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center font-extrabold shadow-lg`}
    >
      {initials}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function StudentProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});

  /* password change */
  const [pwSection, setPwSection] = useState(false);
  const [pwForm, setPwForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErrors, setPwErrors] = useState({});

  /* toast */
  const [toast, setToast] = useState({ message: "", type: "info" });

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "info" }), 3500);
  };

  /* ── Auth + load ── */
  useEffect(() => {
    if (!requireRole([ROLES.STUDENT], router)) return;
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await authAPI.me();
      if (res.data?.status === "success") {
        const p = res.data.data?.profile || res.data.data || {};
        setProfile(p);
        setFormData({
          phone: p.phone || "",
          guardian_name: p.guardian_name || "",
          guardian_phone: p.guardian_phone || "",
          address: p.address || "",
        });
      }
    } catch (err) {
      console.error("Profile load error:", err);
      showToast("Failed to load profile.", "error");
    } finally {
      setLoading(false);
    }
  };

  /* ── Edit profile submit ── */
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await authAPI.updateProfile(formData);
      if (res.data?.status === "success") {
        const updated = res.data.data?.profile || res.data.data;
        setProfile((prev) => ({ ...prev, ...updated, ...formData }));
        setEditing(false);
        showToast("Profile updated successfully!", "success");
      } else {
        showToast(res.data?.message || "Update failed.", "error");
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update profile.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  /* ── Password change ── */
  const validatePw = () => {
    const errs = {};
    if (!pwForm.old_password)
      errs.old_password = "Current password is required.";
    if (!pwForm.new_password) errs.new_password = "New password is required.";
    else if (pwForm.new_password.length < 6)
      errs.new_password = "At least 6 characters required.";
    if (!pwForm.confirm_password)
      errs.confirm_password = "Please confirm your password.";
    else if (pwForm.new_password !== pwForm.confirm_password)
      errs.confirm_password = "Passwords do not match.";
    setPwErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!validatePw()) return;
    setPwSaving(true);
    try {
      const res = await authAPI.updateProfile({
        old_password: pwForm.old_password,
        new_password: pwForm.new_password,
      });
      if (res.data?.status === "success") {
        showToast("Password changed successfully!", "success");
        setPwSection(false);
        setPwForm({ old_password: "", new_password: "", confirm_password: "" });
        setPwErrors({});
      } else {
        showToast(res.data?.message || "Password change failed.", "error");
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to change password.",
        "error",
      );
    } finally {
      setPwSaving(false);
    }
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3">
        <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">Loading profile…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3">
        <span className="text-5xl">😕</span>
        <p className="text-gray-700 font-semibold">Could not load profile</p>
        <button
          onClick={loadProfile}
          className="text-blue-600 underline text-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  const inputClass =
    "w-full px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition";
  const errorClass = "text-xs text-red-500 mt-0.5";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <Toast message={toast.message} type={toast.type} />

      {/* ── Header banner ── */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center sm:items-start gap-5 shadow-lg">
        <Avatar name={profile.full_name} size="lg" />
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-2xl font-extrabold">
            {profile.full_name || "—"}
          </h1>
          <p className="text-blue-200 text-sm mt-0.5">{profile.email || "—"}</p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-3">
            {profile.enrollment_no && (
              <span className="bg-white/20 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full">
                {profile.enrollment_no}
              </span>
            )}
            {profile.branch && (
              <span className="bg-white/20 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full">
                {profile.branch}
              </span>
            )}
            {profile.semester && (
              <span className="bg-white/20 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full">
                Semester {profile.semester}
              </span>
            )}
            {profile.section && (
              <span className="bg-white/20 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full">
                Section {profile.section}
              </span>
            )}
          </div>
        </div>
        {profile.current_cgpa && (
          <div className="bg-white/20 backdrop-blur rounded-xl px-5 py-3 text-center flex-shrink-0">
            <p className="text-[10px] text-blue-200 uppercase tracking-widest">
              CGPA
            </p>
            <p className="text-3xl font-extrabold">{profile.current_cgpa}</p>
          </div>
        )}
      </div>

      {/* ── Personal Info ── */}
      <SectionCard
        title="Personal Information"
        icon="👤"
        action={
          !editing ? (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
              >
                {saving ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  "✓"
                )}
                {saving ? "Saving…" : "Save"}
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setFormData({
                    phone: profile.phone || "",
                    guardian_name: profile.guardian_name || "",
                    guardian_phone: profile.guardian_phone || "",
                    address: profile.address || "",
                  });
                }}
                className="text-sm font-semibold text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition"
              >
                Cancel
              </button>
            </div>
          )
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Read-only fields */}
          <Field label="Full Name" value={profile.full_name} />
          <Field label="Email" value={profile.email} />
          <Field label="Enrollment No." value={profile.enrollment_no} />
          <Field label="Batch Year" value={profile.batch_year} />

          {/* Editable: Phone */}
          <Field label="Phone Number">
            {editing ? (
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, phone: e.target.value }))
                }
                placeholder="e.g. +91 9876543210"
                className={inputClass}
              />
            ) : (
              <p className="text-sm font-medium text-gray-900">
                {profile.phone || (
                  <span className="text-gray-400 italic">Not set</span>
                )}
              </p>
            )}
          </Field>

          {/* Editable: Address */}
          <Field label="Address">
            {editing ? (
              <input
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, address: e.target.value }))
                }
                placeholder="Your address"
                className={inputClass}
              />
            ) : (
              <p className="text-sm font-medium text-gray-900">
                {profile.address || (
                  <span className="text-gray-400 italic">Not set</span>
                )}
              </p>
            )}
          </Field>
        </div>
      </SectionCard>

      {/* ── Academic Info ── */}
      <SectionCard title="Academic Information" icon="🎓">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <Field label="Branch / Department" value={profile.branch} />
          <Field
            label="Semester"
            value={
              profile.semester ? `Semester ${profile.semester}` : undefined
            }
          />
          <Field label="Section" value={profile.section} />
          <Field label="Batch Year" value={profile.batch_year} />
          <Field label="Enrollment No." value={profile.enrollment_no} />
          <Field label="Current CGPA">
            {profile.current_cgpa ? (
              <p className="text-2xl font-extrabold text-blue-600">
                {profile.current_cgpa}
              </p>
            ) : (
              <p className="text-sm text-gray-400 italic">Not available</p>
            )}
          </Field>
        </div>
      </SectionCard>

      {/* ── Guardian Info ── */}
      <SectionCard title="Guardian Information" icon="👨‍👩‍👦">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Editable: Guardian name */}
          <Field label="Guardian Name">
            {editing ? (
              <input
                type="text"
                value={formData.guardian_name}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, guardian_name: e.target.value }))
                }
                placeholder="Guardian's full name"
                className={inputClass}
              />
            ) : (
              <p className="text-sm font-medium text-gray-900">
                {profile.guardian_name || (
                  <span className="text-gray-400 italic">Not set</span>
                )}
              </p>
            )}
          </Field>

          {/* Editable: Guardian phone */}
          <Field label="Guardian Phone">
            {editing ? (
              <input
                type="tel"
                value={formData.guardian_phone}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, guardian_phone: e.target.value }))
                }
                placeholder="Guardian's phone number"
                className={inputClass}
              />
            ) : (
              <p className="text-sm font-medium text-gray-900">
                {profile.guardian_phone || (
                  <span className="text-gray-400 italic">Not set</span>
                )}
              </p>
            )}
          </Field>
        </div>

        {editing && (
          <div className="mt-5 flex gap-3 pt-4 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition disabled:opacity-50"
            >
              {saving && (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {saving ? "Saving…" : "✓ Save Changes"}
            </button>
            <button
              onClick={() => {
                setEditing(false);
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-semibold text-sm px-5 py-2.5 rounded-xl transition"
            >
              Cancel
            </button>
          </div>
        )}
      </SectionCard>

      {/* ── Change Password ── */}
      <SectionCard
        title="Change Password"
        icon="🔒"
        action={
          <button
            onClick={() => {
              setPwSection((p) => !p);
              setPwErrors({});
              setPwForm({
                old_password: "",
                new_password: "",
                confirm_password: "",
              });
            }}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition"
          >
            {pwSection ? "Cancel" : "Change"}
          </button>
        }
      >
        {!pwSection ? (
          <p className="text-sm text-gray-500">
            Keep your account secure. Click <strong>Change</strong> to update
            your password.
          </p>
        ) : (
          <form
            onSubmit={handlePasswordChange}
            className="space-y-4 max-w-md"
            noValidate
          >
            {/* Current password */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={pwForm.old_password}
                onChange={(e) => {
                  setPwForm((f) => ({ ...f, old_password: e.target.value }));
                  setPwErrors((e2) => ({ ...e2, old_password: "" }));
                }}
                className={`${inputClass} ${pwErrors.old_password ? "border-red-400 focus:ring-red-300" : ""}`}
                placeholder="Enter current password"
                autoComplete="current-password"
              />
              {pwErrors.old_password && (
                <p className={errorClass}>{pwErrors.old_password}</p>
              )}
            </div>

            {/* New password */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                New Password
              </label>
              <input
                type="password"
                value={pwForm.new_password}
                onChange={(e) => {
                  setPwForm((f) => ({ ...f, new_password: e.target.value }));
                  setPwErrors((e2) => ({ ...e2, new_password: "" }));
                }}
                className={`${inputClass} ${pwErrors.new_password ? "border-red-400 focus:ring-red-300" : ""}`}
                placeholder="Min 6 characters"
                autoComplete="new-password"
              />
              {pwErrors.new_password && (
                <p className={errorClass}>{pwErrors.new_password}</p>
              )}
              {/* Strength indicator */}
              {pwForm.new_password && (
                <div className="flex gap-1 mt-1.5">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        pwForm.new_password.length >= i * 3
                          ? i <= 1
                            ? "bg-red-400"
                            : i <= 2
                              ? "bg-yellow-400"
                              : i <= 3
                                ? "bg-blue-400"
                                : "bg-green-500"
                          : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={pwForm.confirm_password}
                onChange={(e) => {
                  setPwForm((f) => ({
                    ...f,
                    confirm_password: e.target.value,
                  }));
                  setPwErrors((e2) => ({ ...e2, confirm_password: "" }));
                }}
                className={`${inputClass} ${pwErrors.confirm_password ? "border-red-400 focus:ring-red-300" : ""}`}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
              {pwErrors.confirm_password && (
                <p className={errorClass}>{pwErrors.confirm_password}</p>
              )}
              {pwForm.confirm_password &&
                pwForm.new_password === pwForm.confirm_password && (
                  <p className="text-xs text-green-600 mt-0.5">
                    ✓ Passwords match
                  </p>
                )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={pwSaving}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition disabled:opacity-50"
              >
                {pwSaving && (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                {pwSaving ? "Updating…" : "🔑 Update Password"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPwSection(false);
                  setPwErrors({});
                }}
                className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-semibold text-sm px-5 py-2.5 rounded-xl transition"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </SectionCard>
    </div>
  );
}
