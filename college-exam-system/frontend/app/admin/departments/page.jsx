"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminAPI } from "../../../utils/api";
import { getUserFromStorage, ROLES } from "../../../utils/auth";

/* ─── tiny helpers ─────────────────────────────────────────── */
const ROOM_TYPES = ["CLASSROOM", "LAB", "HALL"];

const Badge = ({ children, color = "gray" }) => {
  const map = {
    green: "bg-green-100 text-green-800 border-green-200",
    red: "bg-red-100 text-red-800 border-red-200",
    blue: "bg-blue-100 text-blue-800 border-blue-200",
    purple: "bg-purple-100 text-purple-800 border-purple-200",
    orange: "bg-orange-100 text-orange-800 border-orange-200",
    gray: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[color]}`}
    >
      {children}
    </span>
  );
};

const roomTypeColor = (t) =>
  ({ CLASSROOM: "blue", LAB: "purple", HALL: "orange" })[t] || "gray";

/* ─── Modal shell ───────────────────────────────────────────── */
const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
        >
          &times;
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

/* ─── Field wrapper ─────────────────────────────────────────── */
const Field = ({ label, error, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {label}
    </label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent";

/* ═══════════════════════════════════════════════════════════════
   PAGE COMPONENT
═══════════════════════════════════════════════════════════════ */
export default function DepartmentsPage() {
  const router = useRouter();

  /* data */
  const [departments, setDepartments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  /* dept modal state */
  const [deptModal, setDeptModal] = useState(false); // "add" | "edit" | false
  const [deptForm, setDeptForm] = useState({
    dept_code: "",
    dept_name: "",
    hod_name: "",
  });
  const [deptEditing, setDeptEditing] = useState(null);
  const [deptErrors, setDeptErrors] = useState({});
  const [deptSaving, setDeptSaving] = useState(false);

  /* room modal state */
  const [roomModal, setRoomModal] = useState(false); // "add" | "edit" | false
  const [roomForm, setRoomForm] = useState({
    room_number: "",
    capacity: "",
    room_type: "CLASSROOM",
  });
  const [roomEditing, setRoomEditing] = useState(null);
  const [roomErrors, setRoomErrors] = useState({});
  const [roomSaving, setRoomSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  /* room filter */
  const [roomFilter, setRoomFilter] = useState("ALL"); // ALL | AVAILABLE | UNAVAILABLE

  /* ── auth ── */
  useEffect(() => {
    const u = getUserFromStorage();
    if (!u || u.role !== ROLES.ADMIN) {
      router.push("/auth/login");
      return;
    }
    loadAll();
  }, []);

  const flash = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  /* ── loaders ── */
  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [deptRes, roomRes] = await Promise.allSettled([
        adminAPI.getDepartments(),
        adminAPI.getRooms(false),
      ]);

      if (
        deptRes.status === "fulfilled" &&
        deptRes.value.data?.status === "success"
      ) {
        const raw = deptRes.value.data.data;
        setDepartments(Array.isArray(raw) ? raw : raw?.departments ?? []);
      }

      if (
        roomRes.status === "fulfilled" &&
        roomRes.value.data?.status === "success"
      ) {
        const raw = roomRes.value.data.data;
        setRooms(Array.isArray(raw) ? raw : raw?.rooms ?? []);
      }
    } catch (e) {
      setError("Failed to load data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  /* ══════════════════════════════════════════
     DEPARTMENT CRUD
  ══════════════════════════════════════════ */
  const openAddDept = () => {
    setDeptForm({ dept_code: "", dept_name: "", hod_name: "" });
    setDeptErrors({});
    setDeptEditing(null);
    setDeptModal("add");
  };

  const openEditDept = (dept) => {
    setDeptForm({
      dept_code: dept.dept_code || "",
      dept_name: dept.dept_name || "",
      hod_name: dept.hod_name || "",
    });
    setDeptErrors({});
    setDeptEditing(dept);
    setDeptModal("edit");
  };

  const validateDept = () => {
    const e = {};
    if (!deptForm.dept_code.trim()) e.dept_code = "Department code is required";
    if (!deptForm.dept_name.trim()) e.dept_name = "Department name is required";
    setDeptErrors(e);
    return Object.keys(e).length === 0;
  };

  const saveDept = async () => {
    if (!validateDept()) return;
    setDeptSaving(true);
    try {
      if (deptModal === "add") {
        await adminAPI.createDepartment(deptForm);
        flash("Department added successfully!");
      } else {
        /* update – use createDepartment or a generic PUT if available */
        await adminAPI.createDepartment({ ...deptForm, _method: "PUT", id: deptEditing?.dept_id });
        flash("Department updated successfully!");
      }
      setDeptModal(false);
      loadAll();
    } catch (e) {
      setDeptErrors({
        submit: e.response?.data?.message || "Failed to save department.",
      });
    } finally {
      setDeptSaving(false);
    }
  };

  /* ══════════════════════════════════════════
     ROOM CRUD
  ══════════════════════════════════════════ */
  const openAddRoom = () => {
    setRoomForm({ room_number: "", capacity: "", room_type: "CLASSROOM" });
    setRoomErrors({});
    setRoomEditing(null);
    setRoomModal("add");
  };

  const openEditRoom = (room) => {
    setRoomForm({
      room_number: room.room_number || "",
      capacity: room.capacity ?? "",
      room_type: room.room_type || "CLASSROOM",
    });
    setRoomErrors({});
    setRoomEditing(room);
    setRoomModal("edit");
  };

  const validateRoom = () => {
    const e = {};
    if (!roomForm.room_number.trim()) e.room_number = "Room number is required";
    if (!roomForm.capacity || isNaN(Number(roomForm.capacity)) || Number(roomForm.capacity) < 1)
      e.capacity = "Valid capacity is required";
    if (!roomForm.room_type) e.room_type = "Room type is required";
    setRoomErrors(e);
    return Object.keys(e).length === 0;
  };

  const saveRoom = async () => {
    if (!validateRoom()) return;
    setRoomSaving(true);
    const payload = {
      ...roomForm,
      capacity: Number(roomForm.capacity),
    };
    try {
      if (roomModal === "add") {
        await adminAPI.createRoom(payload);
        flash("Room added successfully!");
      } else {
        await adminAPI.updateRoom(roomEditing.room_id, payload);
        flash("Room updated successfully!");
      }
      setRoomModal(false);
      loadAll();
    } catch (e) {
      setRoomErrors({
        submit: e.response?.data?.message || "Failed to save room.",
      });
    } finally {
      setRoomSaving(false);
    }
  };

  const toggleAvailability = async (room) => {
    setTogglingId(room.room_id);
    try {
      await adminAPI.updateRoom(room.room_id, {
        room_number: room.room_number,
        capacity: room.capacity,
        room_type: room.room_type,
        is_available: !room.is_available,
      });
      flash(
        `Room ${room.room_number} marked as ${!room.is_available ? "available" : "unavailable"}.`
      );
      loadAll();
    } catch (e) {
      setError("Failed to toggle room availability.");
    } finally {
      setTogglingId(null);
    }
  };

  /* ── filtered rooms ── */
  const filteredRooms = rooms.filter((r) => {
    if (roomFilter === "AVAILABLE") return !!r.is_available;
    if (roomFilter === "UNAVAILABLE") return !r.is_available;
    return true;
  });

  /* ══════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center gap-2 text-indigo-200 text-sm mb-1">
            <Link href="/admin/dashboard" className="hover:text-white">
              🏠 Dashboard
            </Link>
            <span>›</span>
            <span className="text-white font-medium">Departments & Rooms</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Departments & Rooms</h1>
              <p className="text-indigo-200 text-sm mt-0.5">
                Manage academic departments and examination venues
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Flash / Error */}
        {successMsg && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 flex items-center gap-3">
            <span>✅</span>
            <span className="text-sm font-medium">{successMsg}</span>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex items-center gap-3">
            <span>⚠️</span>
            <span className="text-sm">{error}</span>
            <button
              onClick={() => setError("")}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        )}

        {/* ═══ DEPARTMENTS SECTION ═══ */}
        <section>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Section header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl">
                  🏛️
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">
                    Departments
                  </h2>
                  <p className="text-xs text-gray-400">
                    {departments.length} department
                    {departments.length !== 1 ? "s" : ""} registered
                  </p>
                </div>
              </div>
              <button
                onClick={openAddDept}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                ＋ Add Department
              </button>
            </div>

            {/* Table */}
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : departments.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <div className="text-5xl mb-3">🏛️</div>
                <p className="font-medium">No departments found</p>
                <p className="text-sm mt-1">
                  Click "Add Department" to get started
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {[
                        "#",
                        "Code",
                        "Department Name",
                        "HOD",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {departments.map((dept, idx) => (
                      <tr
                        key={dept.dept_id || idx}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-gray-400 text-xs">
                          {idx + 1}
                        </td>
                        <td className="px-6 py-4">
                          <Badge color="indigo">{dept.dept_code}</Badge>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-800">
                          {dept.dept_name}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {dept.hod_name || (
                            <span className="text-gray-300 italic">
                              Not assigned
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => openEditDept(dept)}
                            className="text-indigo-600 hover:text-indigo-800 font-medium text-xs border border-indigo-200 hover:border-indigo-400 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            ✏️ Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* ═══ ROOMS SECTION ═══ */}
        <section>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Section header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center text-xl">
                  🚪
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Rooms</h2>
                  <p className="text-xs text-gray-400">
                    {rooms.length} room{rooms.length !== 1 ? "s" : ""} ·{" "}
                    {rooms.filter((r) => r.is_available).length} available
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {/* filter tabs */}
                <div className="flex bg-gray-100 rounded-lg p-1 text-sm">
                  {["ALL", "AVAILABLE", "UNAVAILABLE"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setRoomFilter(f)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        roomFilter === f
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {f === "ALL"
                        ? "All"
                        : f === "AVAILABLE"
                          ? "✅ Available"
                          : "❌ Unavailable"}
                    </button>
                  ))}
                </div>
                <button
                  onClick={openAddRoom}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  ＋ Add Room
                </button>
              </div>
            </div>

            {/* Rooms table */}
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <div className="text-5xl mb-3">🚪</div>
                <p className="font-medium">No rooms found</p>
                <p className="text-sm mt-1">
                  {roomFilter !== "ALL"
                    ? `No ${roomFilter.toLowerCase()} rooms`
                    : 'Click "Add Room" to get started'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {[
                        "#",
                        "Room No.",
                        "Capacity",
                        "Type",
                        "Availability",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredRooms.map((room, idx) => (
                      <tr
                        key={room.room_id || idx}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-gray-400 text-xs">
                          {idx + 1}
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-800">
                          {room.room_number}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          <span className="flex items-center gap-1">
                            👥 {room.capacity}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge color={roomTypeColor(room.room_type)}>
                            {room.room_type}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          {room.is_available ? (
                            <Badge color="green">✅ Available</Badge>
                          ) : (
                            <Badge color="red">❌ Unavailable</Badge>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditRoom(room)}
                              className="text-indigo-600 hover:text-indigo-800 font-medium text-xs border border-indigo-200 hover:border-indigo-400 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => toggleAvailability(room)}
                              disabled={togglingId === room.room_id}
                              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                                room.is_available
                                  ? "border-red-200 text-red-600 hover:border-red-400 hover:bg-red-50"
                                  : "border-green-200 text-green-600 hover:border-green-400 hover:bg-green-50"
                              } disabled:opacity-50`}
                            >
                              {togglingId === room.room_id
                                ? "…"
                                : room.is_available
                                  ? "Mark Unavailable"
                                  : "Mark Available"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Rooms summary footer */}
            {!loading && rooms.length > 0 && (
              <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500">
                <span>Total: {rooms.length}</span>
                <span className="text-green-600 font-medium">
                  Available: {rooms.filter((r) => r.is_available).length}
                </span>
                <span className="text-red-500">
                  Unavailable: {rooms.filter((r) => !r.is_available).length}
                </span>
                {ROOM_TYPES.map((t) => (
                  <span key={t}>
                    {t}: {rooms.filter((r) => r.room_type === t).length}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ═══ DEPARTMENT MODAL ═══ */}
      {deptModal && (
        <Modal
          title={deptModal === "add" ? "Add Department" : "Edit Department"}
          onClose={() => setDeptModal(false)}
        >
          <div className="space-y-4">
            <Field label="Department Code *" error={deptErrors.dept_code}>
              <input
                className={inputCls}
                placeholder="e.g. CSE"
                value={deptForm.dept_code}
                onChange={(e) =>
                  setDeptForm((p) => ({
                    ...p,
                    dept_code: e.target.value.toUpperCase(),
                  }))
                }
                maxLength={10}
              />
            </Field>

            <Field label="Department Name *" error={deptErrors.dept_name}>
              <input
                className={inputCls}
                placeholder="e.g. Computer Science & Engineering"
                value={deptForm.dept_name}
                onChange={(e) =>
                  setDeptForm((p) => ({ ...p, dept_name: e.target.value }))
                }
              />
            </Field>

            <Field label="HOD Name" error={deptErrors.hod_name}>
              <input
                className={inputCls}
                placeholder="e.g. Dr. Ramesh Kumar"
                value={deptForm.hod_name}
                onChange={(e) =>
                  setDeptForm((p) => ({ ...p, hod_name: e.target.value }))
                }
              />
            </Field>

            {deptErrors.submit && (
              <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
                {deptErrors.submit}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeptModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveDept}
                disabled={deptSaving}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {deptSaving && (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                {deptModal === "add" ? "Add Department" : "Save Changes"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ═══ ROOM MODAL ═══ */}
      {roomModal && (
        <Modal
          title={roomModal === "add" ? "Add Room" : "Edit Room"}
          onClose={() => setRoomModal(false)}
        >
          <div className="space-y-4">
            <Field label="Room Number *" error={roomErrors.room_number}>
              <input
                className={inputCls}
                placeholder="e.g. A-101"
                value={roomForm.room_number}
                onChange={(e) =>
                  setRoomForm((p) => ({ ...p, room_number: e.target.value }))
                }
              />
            </Field>

            <Field label="Capacity *" error={roomErrors.capacity}>
              <input
                className={inputCls}
                type="number"
                min="1"
                max="1000"
                placeholder="e.g. 60"
                value={roomForm.capacity}
                onChange={(e) =>
                  setRoomForm((p) => ({ ...p, capacity: e.target.value }))
                }
              />
            </Field>

            <Field label="Room Type *" error={roomErrors.room_type}>
              <select
                className={inputCls}
                value={roomForm.room_type}
                onChange={(e) =>
                  setRoomForm((p) => ({ ...p, room_type: e.target.value }))
                }
              >
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            {/* Type descriptions */}
            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              {[
                {
                  type: "CLASSROOM",
                  icon: "🏫",
                  desc: "Standard lecture room",
                  color: "blue",
                },
                {
                  type: "LAB",
                  icon: "🔬",
                  desc: "Computer / science lab",
                  color: "purple",
                },
                {
                  type: "HALL",
                  icon: "🏟️",
                  desc: "Large examination hall",
                  color: "orange",
                },
              ].map(({ type, icon, desc, color }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setRoomForm((p) => ({ ...p, room_type: type }))
                  }
                  className={`p-2 rounded-lg border-2 transition-all ${
                    roomForm.room_type === type
                      ? `border-${color}-400 bg-${color}-50`
                      : "border-gray-100 hover:border-gray-300"
                  }`}
                >
                  <div className="text-xl">{icon}</div>
                  <div className="font-semibold">{type}</div>
                  <div className="text-gray-400">{desc}</div>
                </button>
              ))}
            </div>

            {roomErrors.submit && (
              <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
                {roomErrors.submit}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setRoomModal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveRoom}
                disabled={roomSaving}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {roomSaving && (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                {roomModal === "add" ? "Add Room" : "Save Changes"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
