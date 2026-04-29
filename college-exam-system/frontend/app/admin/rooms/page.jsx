"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { adminAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ toasts, remove }) {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${t.type === "success" ? "bg-green-600" : "bg-red-600"}`}
        >
          <span className="mt-0.5">{t.type === "success" ? "✓" : "✕"}</span>
          <span className="flex-1">{t.message}</span>
          <button
            onClick={() => remove(t.id)}
            className="opacity-70 hover:opacity-100 ml-1"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">
        {label}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

const inputCls =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const selectCls = inputCls;

const ROOM_TYPES = ["EXAM_HALL", "LAB", "CLASSROOM"];
const BLOCKS = ["A", "B", "C", "D", "E", "F"];

const emptyForm = {
  room_number: "",
  block: "",
  capacity: "",
  room_type: "EXAM_HALL",
  is_available: true,
  floor: "",
  notes: "",
};

function RoomTypeBadge({ type }) {
  const map = {
    EXAM_HALL: "bg-blue-100 text-blue-700",
    LAB: "bg-green-100 text-green-700",
    CLASSROOM: "bg-yellow-100 text-yellow-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded text-xs font-semibold ${map[type] || "bg-gray-100 text-gray-600"}`}
    >
      {type?.replace("_", " ")}
    </span>
  );
}

export default function RoomsPage() {
  const router = useRouter();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // filters
  const [filterType, setFilterType] = useState("");
  const [filterAvail, setFilterAvail] = useState("");
  const [filterBlock, setFilterBlock] = useState("");
  const [search, setSearch] = useState("");

  // modals
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selected, setSelected] = useState(null);

  // form
  const [form, setFormState] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  useEffect(() => {
    requireRole([ROLES.ADMIN], router);
    loadRooms();
  }, []);

  const loadRooms = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getRooms();
      if (res.data?.status === "success") {
        setRooms(res.data.data || []);
      }
    } catch {
      addToast("Failed to load rooms", "error");
    } finally {
      setLoading(false);
    }
  };

  // ─── Client-side filtering ────────────────────────────────────────────────
  const filtered = rooms.filter((r) => {
    if (filterType && r.room_type !== filterType) return false;
    if (filterBlock && r.block !== filterBlock) return false;
    if (filterAvail === "available" && !r.is_available) return false;
    if (filterAvail === "unavailable" && r.is_available) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !r.room_number?.toLowerCase().includes(q) &&
        !r.block?.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  // ─── Stats ────────────────────────────────────────────────────────────────
  const totalCapacity = rooms.reduce(
    (s, r) => s + (Number(r.capacity) || 0),
    0,
  );
  const availableCount = rooms.filter((r) => r.is_available).length;
  const examHallCount = rooms.filter((r) => r.room_type === "EXAM_HALL").length;

  const validate = () => {
    const e = {};
    if (!form.room_number.trim()) e.room_number = "Room number is required";
    if (!form.block) e.block = "Block is required";
    if (!form.capacity) e.capacity = "Capacity is required";
    else if (isNaN(form.capacity) || Number(form.capacity) < 1)
      e.capacity = "Must be at least 1";
    else if (Number(form.capacity) > 1000)
      e.capacity = "Capacity too large (max 1000)";
    if (!form.room_type) e.room_type = "Room type is required";
    return e;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        is_available:
          form.is_available === true || form.is_available === "true",
      };
      const res = await adminAPI.createRoom(payload);
      if (res.data?.status === "success") {
        addToast("Room added successfully");
        setShowAdd(false);
        setFormState(emptyForm);
        setErrors({});
        loadRooms();
      } else {
        addToast(res.data?.message || "Failed to add room", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add room", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (r) => {
    setSelected(r);
    setFormState({
      room_number: r.room_number || "",
      block: r.block || "",
      capacity: String(r.capacity || ""),
      room_type: r.room_type || "EXAM_HALL",
      is_available: r.is_available !== false,
      floor: String(r.floor || ""),
      notes: r.notes || "",
    });
    setErrors({});
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        is_available:
          form.is_available === true || form.is_available === "true",
      };
      const res = await adminAPI.updateRoom(
        selected.room_id || selected.id,
        payload,
      );
      if (res.data?.status === "success") {
        addToast("Room updated");
        setShowEdit(false);
        setFormState(emptyForm);
        setErrors({});
        loadRooms();
      } else {
        addToast(res.data?.message || "Update failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (r) => {
    try {
      const res = await adminAPI.updateRoom(r.room_id || r.id, {
        is_available: !r.is_available,
      });
      if (res.data?.status === "success") {
        addToast(
          `Room marked as ${!r.is_available ? "available" : "unavailable"}`,
        );
        loadRooms();
      } else {
        addToast("Update failed", "error");
      }
    } catch {
      addToast("Update failed", "error");
    }
  };

  const setField = (k, v) => {
    setFormState((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  const RoomForm = useMemo(() => ({ isEdit, onSubmit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Room Number *" error={errors.room_number}>
          <input
            className={inputCls}
            value={form.room_number}
            onChange={(e) => setField("room_number", e.target.value)}
            placeholder="e.g. 101, A-201, LAB-3"
            autoFocus
          />
        </Field>
        <Field label="Block *" error={errors.block}>
          <select
            className={selectCls}
            value={form.block}
            onChange={(e) => setField("block", e.target.value)}
          >
            <option value="">Select Block</option>
            {BLOCKS.map((b) => (
              <option key={b} value={b}>
                Block {b}
              </option>
            ))}
            <option value="MAIN">Main Building</option>
            <option value="ANNEX">Annex</option>
          </select>
        </Field>
        <Field label="Capacity *" error={errors.capacity}>
          <input
            className={inputCls}
            type="number"
            min="1"
            max="1000"
            value={form.capacity}
            onChange={(e) => setField("capacity", e.target.value)}
            placeholder="e.g. 60"
          />
        </Field>
        <Field label="Room Type *" error={errors.room_type}>
          <select
            className={selectCls}
            value={form.room_type}
            onChange={(e) => setField("room_type", e.target.value)}
          >
            {ROOM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Floor">
          <input
            className={inputCls}
            type="number"
            min="0"
            max="20"
            value={form.floor}
            onChange={(e) => setField("floor", e.target.value)}
            placeholder="Floor number (0 = Ground)"
          />
        </Field>
        <Field label="Availability">
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setField("is_available", !form.is_available)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.is_available ? "bg-green-500" : "bg-gray-300"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${form.is_available ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
            <span
              className={`text-sm font-medium ${form.is_available ? "text-green-700" : "text-gray-500"}`}
            >
              {form.is_available ? "Available" : "Not Available"}
            </span>
          </div>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea
              className={inputCls}
              rows={2}
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
              placeholder="Any special notes about this room…"
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={() => {
            isEdit ? setShowEdit(false) : setShowAdd(false);
            setErrors({});
          }}
          className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
        >
          {saving && <Spinner />} {isEdit ? "Save Changes" : "Add Room"}
        </button>
      </div>
    </form>
  ), [form, errors, saving]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast
        toasts={toasts}
        remove={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Room Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage exam halls, labs and classrooms
            </p>
          </div>
          <button
            onClick={() => {
              setFormState(emptyForm);
              setErrors({});
              setShowAdd(true);
            }}
            className="flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            + Add Room
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Stats */}
        {!loading && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{rooms.length}</p>
              <p className="text-xs text-gray-500 mt-1">Total Rooms</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-green-600">
                {availableCount}
              </p>
              <p className="text-xs text-gray-500 mt-1">Available</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-purple-600">
                {examHallCount}
              </p>
              <p className="text-xs text-gray-500 mt-1">Exam Halls</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-orange-600">
                {totalCapacity.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">Total Capacity</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Search
              </label>
              <input
                className={inputCls}
                placeholder="Room number or block…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-36">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Room Type
              </label>
              <select
                className={selectCls}
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-36">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Block
              </label>
              <select
                className={selectCls}
                value={filterBlock}
                onChange={(e) => setFilterBlock(e.target.value)}
              >
                <option value="">All Blocks</option>
                {BLOCKS.map((b) => (
                  <option key={b} value={b}>
                    Block {b}
                  </option>
                ))}
                <option value="MAIN">Main Building</option>
                <option value="ANNEX">Annex</option>
              </select>
            </div>
            <div className="w-40">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Availability
              </label>
              <select
                className={selectCls}
                value={filterAvail}
                onChange={(e) => setFilterAvail(e.target.value)}
              >
                <option value="">All</option>
                <option value="available">Available Only</option>
                <option value="unavailable">Unavailable Only</option>
              </select>
            </div>
            <button
              onClick={() => {
                setSearch("");
                setFilterType("");
                setFilterBlock("");
                setFilterAvail("");
              }}
              className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Room Cards / Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {loading ? "Loading…" : `${filtered.length} room(s)`}
            </p>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-400 text-sm">Loading rooms…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <div className="text-5xl mb-3">🏫</div>
              <p className="text-sm">No rooms found</p>
              <button
                onClick={() => {
                  setFormState(emptyForm);
                  setErrors({});
                  setShowAdd(true);
                }}
                className="mt-3 text-blue-600 text-sm hover:underline"
              >
                Add your first room
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    <th className="px-4 py-3 text-left">Room No.</th>
                    <th className="px-4 py-3 text-left">Block</th>
                    <th className="px-4 py-3 text-left">Floor</th>
                    <th className="px-4 py-3 text-left">Capacity</th>
                    <th className="px-4 py-3 text-left">Type</th>
                    <th className="px-4 py-3 text-left">Notes</th>
                    <th className="px-4 py-3 text-left">Availability</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((r) => (
                    <tr
                      key={r.room_id || r.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-800">
                        {r.room_number}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                          Block {r.block}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-center">
                        {r.floor != null ? `F${r.floor}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <span className="text-gray-700 font-semibold">
                            {r.capacity}
                          </span>
                          <span className="text-gray-400 text-xs">seats</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <RoomTypeBadge type={r.room_type} />
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs max-w-[140px] truncate">
                        {r.notes || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleAvailability(r)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                            r.is_available
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-red-100 text-red-600 hover:bg-red-200"
                          }`}
                          title="Click to toggle"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${r.is_available ? "bg-green-500" : "bg-red-500"}`}
                          />
                          {r.is_available ? "Available" : "Unavailable"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(r)}
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => {
                              setSelected(r);
                              setShowDelete(true);
                            }}
                            className="p-1.5 rounded text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Room grid view (visual supplement) */}
        {!loading && filtered.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-700 mb-4 text-sm">
              Room Availability Overview
            </h3>
            <div className="flex flex-wrap gap-2">
              {filtered.map((r) => (
                <div
                  key={r.room_id || r.id}
                  title={`${r.room_number} | ${r.room_type} | Cap: ${r.capacity}`}
                  className={`flex flex-col items-center justify-center w-20 h-16 rounded-lg border-2 cursor-pointer transition-all hover:scale-105 ${
                    r.is_available
                      ? "border-green-300 bg-green-50"
                      : "border-red-200 bg-red-50"
                  }`}
                  onClick={() => openEdit(r)}
                >
                  <span className="text-xs font-bold text-gray-700">
                    {r.room_number}
                  </span>
                  <span className="text-xs text-gray-400">Blk {r.block}</span>
                  <span className="text-xs text-gray-500">{r.capacity}🪑</span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-green-100 border border-green-300 inline-block" />{" "}
                Available
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-red-50 border border-red-200 inline-block" />{" "}
                Unavailable
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <Modal
          title="Add New Room"
          onClose={() => {
            setShowAdd(false);
            setErrors({});
          }}
        >
          <RoomForm isEdit={false} onSubmit={handleAdd} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title={`Edit Room — ${selected?.room_number}`}
          onClose={() => {
            setShowEdit(false);
            setErrors({});
          }}
        >
          <RoomForm isEdit={true} onSubmit={handleEdit} />
        </Modal>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Modal title="Delete Room" onClose={() => setShowDelete(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">⚠️</div>
            <p className="text-gray-700 font-medium">Delete room</p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              Room {selected?.room_number} — Block {selected?.block}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              This room will be unassigned from all scheduled exams.
            </p>
            <div className="flex gap-3 justify-center mt-6">
              <button
                onClick={() => setShowDelete(false)}
                className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setSaving(true);
                  try {
                    // Note: adminAPI does not have a deleteRoom — we use updateRoom to mark inactive
                    const res = await adminAPI.updateRoom(
                      selected.room_id || selected.id,
                      { is_available: false, status: "DELETED" },
                    );
                    if (res.data?.status === "success") {
                      addToast("Room removed");
                      setShowDelete(false);
                      loadRooms();
                    } else {
                      addToast(res.data?.message || "Delete failed", "error");
                    }
                  } catch (err) {
                    addToast(
                      err.response?.data?.message || "Delete failed",
                      "error",
                    );
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving}
                className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Spinner />} Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
