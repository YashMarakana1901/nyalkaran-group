"use client";

import React, { useState, useMemo } from "react";
import { fmt, today } from "@/utils/data";
import { Badge, Btn, Modal, Input, Select, SectionHeader, EmptyState } from "./UI";

interface Expense {
  id: number;
  amount: number;
  date: string;
  note: string;
  category: string;
  memberId?: number | null;
  memberName?: string;
  paymentMode?: string;
}

interface Member {
  id: number;
  name: string;
}

interface ExpensesPageProps {
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  members?: Member[];
  onSave?: () => void;
  saveStatus?: "idle" | "saving" | "saved" | "error";
}

const CATEGORIES = ["General", "Office", "Refreshment", "Marketing", "Travel", "Salary", "Maintenance", "Utilities", "Other"];
const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card", "Other"];

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
      <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-black ${color || "text-slate-800"}`}>{value}</div>
    </div>
  );
}

export default function ExpensesPage({
  expenses,
  setExpenses,
  members = [],
  onSave,
  saveStatus,
}: ExpensesPageProps) {
  const [activeTab, setActiveTab] = useState<"expenses" | "notes" | "summary">("expenses");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Filters
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterMember, setFilterMember] = useState("All");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterPaymentMode, setFilterPaymentMode] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "amount_desc" | "amount_asc">("date_desc");

  const emptyForm: Partial<Expense> = {
    amount: 0,
    date: today(),
    note: "",
    category: "General",
    memberId: null,
    paymentMode: "Cash",
  };
  const [form, setForm] = useState<Partial<Expense>>(emptyForm);

  const getMemberName = (id?: number | null) => {
    if (!id) return "—";
    return members.find((m) => m.id === id)?.name || `Member #${id}`;
  };

  // Filtered + sorted expenses
  const filtered = useMemo(() => {
    let list = [...expenses];

    if (filterCategory !== "All") list = list.filter((e) => e.category === filterCategory);
    if (filterMember !== "All") list = list.filter((e) => String(e.memberId) === filterMember);
    if (filterPaymentMode !== "All") list = list.filter((e) => e.paymentMode === filterPaymentMode);
    if (filterMonth) list = list.filter((e) => e.date?.startsWith(filterMonth));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.note?.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          getMemberName(e.memberId).toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sortBy === "date_desc") return b.date.localeCompare(a.date);
      if (sortBy === "date_asc") return a.date.localeCompare(b.date);
      if (sortBy === "amount_desc") return Number(b.amount) - Number(a.amount);
      if (sortBy === "amount_asc") return Number(a.amount) - Number(b.amount);
      return 0;
    });

    return list;
  }, [expenses, filterCategory, filterMember, filterPaymentMode, filterMonth, searchQuery, sortBy]);

  const totalExpenses = filtered.reduce((acc, e) => acc + Number(e.amount), 0);
  const allTotal = expenses.reduce((acc, e) => acc + Number(e.amount), 0);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  // Member breakdown
  const memberBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      const name = getMemberName(e.memberId);
      map[name] = (map[name] || 0) + Number(e.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses, members]);

  const handleSubmit = () => {
    if (!form.amount || !form.date) return;

    if (editingExpense) {
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === editingExpense.id
            ? { ...e, ...form, amount: Number(form.amount) }
            : e
        )
      );
      setEditingExpense(null);
    } else {
      const entry: Expense = {
        id: Date.now(),
        amount: Number(form.amount),
        date: form.date || today(),
        note: form.note || "",
        category: form.category || "General",
        memberId: form.memberId || null,
        paymentMode: form.paymentMode || "Cash",
      };
      setExpenses((prev) => [entry, ...prev]);
    }

    setShowAddModal(false);
    setForm(emptyForm);
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setForm({ ...expense });
    setShowAddModal(true);
  };

  const confirmDelete = (id: number) => setDeleteConfirmId(id);

  const handleDelete = () => {
    if (deleteConfirmId !== null) {
      setExpenses((prev) => prev.filter((e) => e.id !== deleteConfirmId));
      setDeleteConfirmId(null);
    }
  };

  const clearFilters = () => {
    setFilterCategory("All");
    setFilterMember("All");
    setFilterMonth("");
    setFilterPaymentMode("All");
    setSearchQuery("");
    setSortBy("date_desc");
  };

  const hasActiveFilters =
    filterCategory !== "All" ||
    filterMember !== "All" ||
    filterMonth !== "" ||
    filterPaymentMode !== "All" ||
    searchQuery !== "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
          {(["expenses", "notes", "summary"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-lg text-sm font-bold capitalize transition-all ${
                activeTab === tab
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "expenses" ? "💸" : tab === "notes" ? "📝" : "📊"} {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {saveStatus && saveStatus !== "idle" && (
            <span
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border
              ${saveStatus === "saving" ? "bg-amber-50 text-amber-700 border-amber-200" : ""}
              ${saveStatus === "saved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : ""}
              ${saveStatus === "error" ? "bg-red-50 text-red-600 border-red-200" : ""}
            `}
            >
              {saveStatus === "saving" && "💾 Saving…"}
              {saveStatus === "saved" && "✓ Saved"}
              {saveStatus === "error" && "⚠ Save failed"}
            </span>
          )}
          {onSave && (
            <Btn onClick={onSave} disabled={saveStatus === "saving"}>
              💾 Save All
            </Btn>
          )}
          <button
            onClick={() => {
              setEditingExpense(null);
              setForm(emptyForm);
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-amber-400 text-white rounded-xl font-bold hover:bg-amber-500 transition-all shadow-sm text-sm"
          >
            + Add Expense
          </button>
        </div>
      </div>

      {/* EXPENSES TAB */}
      {activeTab === "expenses" && (
        <div className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total (Filtered)" value={fmt(totalExpenses)} color="text-slate-800" />
            <StatCard label="Grand Total" value={fmt(allTotal)} color="text-rose-600" />
            <StatCard label="Entries Shown" value={String(filtered.length)} color="text-indigo-600" />
            <StatCard
              label="Avg per Entry"
              value={fmt(filtered.length ? totalExpenses / filtered.length : 0)}
              color="text-amber-600"
            />
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-700">🔍 Filters & Search</span>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-700 font-semibold">
                  ✕ Clear All
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="col-span-2 md:col-span-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select
                value={filterMember}
                onChange={(e) => setFilterMember(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="All">All Members</option>
                {members.map((m) => (
                  <option key={m.id} value={String(m.id)}>{m.name}</option>
                ))}
              </select>
              <select
                value={filterPaymentMode}
                onChange={(e) => setFilterPaymentMode(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="All">All Payment Modes</option>
                {PAYMENT_MODES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="date_desc">Date ↓ Newest</option>
                <option value="date_asc">Date ↑ Oldest</option>
                <option value="amount_desc">Amount ↓ High</option>
                <option value="amount_asc">Amount ↑ Low</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {["#", "Date", "Member", "Category", "Payment Mode", "Note", "Amount", "Actions"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12">
                        <EmptyState icon="💸" title="No expenses found" sub="Try adjusting filters or add a new expense." />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((e, idx) => (
                      <tr key={e.id} className="border-b border-gray-100 last:border-0 hover:bg-amber-50/40 transition-colors">
                        <td className="px-4 py-3 text-gray-400 text-xs font-medium">{idx + 1}</td>
                        <td className="px-4 py-3 text-gray-600 font-medium whitespace-nowrap">{e.date}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {e.memberId ? (
                            <Badge text={getMemberName(e.memberId)} color="purple" />
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge text={e.category} color="indigo" />
                        </td>
                        <td className="px-4 py-3">
                          {e.paymentMode ? (
                            <Badge text={e.paymentMode} color="green" />
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-800 font-medium max-w-xs truncate" title={e.note}>
                          {e.note || "—"}
                        </td>
                        <td className="px-4 py-3 font-bold text-rose-600 whitespace-nowrap">{fmt(e.amount)}</td>
                        <td className="px-4 py-3 flex items-center gap-2">
                          <button
                            onClick={() => openEdit(e)}
                            className="text-indigo-400 hover:text-indigo-600 font-bold transition-all text-base"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => confirmDelete(e.id)}
                            className="text-red-400 hover:text-red-600 font-bold transition-all text-base"
                            title="Delete"
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filtered.length > 0 && (
                  <tfoot className="bg-gray-50 border-t-2 border-gray-200">
                    <tr>
                      <td colSpan={6} className="px-4 py-3 text-sm font-bold text-gray-600">
                        Total ({filtered.length} entries)
                      </td>
                      <td className="px-4 py-3 font-black text-rose-600">{fmt(totalExpenses)}</td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* NOTES TAB */}
      {activeTab === "notes" && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
          <SectionHeader title="Expense Notes" sub="Notes attached to expenses appear here." />
          <div className="space-y-3">
            {expenses.filter((e) => e.note).length === 0 ? (
              <EmptyState icon="📝" title="No notes found" sub="Notes attached to expenses will appear here." />
            ) : (
              expenses
                .filter((e) => e.note)
                .map((e) => (
                  <div key={e.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex justify-between items-start mb-2 flex-wrap gap-2">
                      <div className="flex gap-2 flex-wrap">
                        <Badge text={e.category} color="amber" />
                        {e.memberId && <Badge text={getMemberName(e.memberId)} color="purple" />}
                        {e.paymentMode && <Badge text={e.paymentMode} color="green" />}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-rose-500">{fmt(e.amount)}</span>
                        <span className="text-xs text-gray-400 font-medium">{e.date}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 font-medium leading-relaxed">{e.note}</p>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* SUMMARY TAB */}
      {activeTab === "summary" && (
        <div className="space-y-6">
          {/* Category Summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <SectionHeader title="By Category" sub="Total expenses grouped by category." />
            <div className="mt-4 space-y-3">
              {categoryBreakdown.length === 0 ? (
                <EmptyState icon="📊" title="No data" sub="Add expenses to see breakdown." />
              ) : (
                categoryBreakdown.map(([cat, amt]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <div className="w-28 text-sm font-semibold text-gray-700 truncate">{cat}</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-indigo-400 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (amt / allTotal) * 100)}%` }}
                      />
                    </div>
                    <div className="w-24 text-right text-sm font-bold text-rose-600">{fmt(amt)}</div>
                    <div className="w-12 text-right text-xs text-gray-400">
                      {allTotal ? Math.round((amt / allTotal) * 100) : 0}%
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Member Summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <SectionHeader title="By Member" sub="Total expenses grouped by member." />
            <div className="mt-4 space-y-3">
              {memberBreakdown.length === 0 ? (
                <EmptyState icon="👤" title="No data" sub="Assign members to expenses to see breakdown." />
              ) : (
                memberBreakdown.map(([name, amt]) => (
                  <div key={name} className="flex items-center gap-3">
                    <div className="w-28 text-sm font-semibold text-gray-700 truncate">{name}</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (amt / allTotal) * 100)}%` }}
                      />
                    </div>
                    <div className="w-24 text-right text-sm font-bold text-rose-600">{fmt(amt)}</div>
                    <div className="w-12 text-right text-xs text-gray-400">
                      {allTotal ? Math.round((amt / allTotal) * 100) : 0}%
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {showAddModal && (
        <Modal
          title={editingExpense ? "Edit Expense" : "Add New Expense"}
          onClose={() => { setShowAddModal(false); setEditingExpense(null); setForm(emptyForm); }}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Amount"
                type="number"
                value={form.amount || ""}
                onChange={(e) => setForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                placeholder="0.00"
              />
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Select
                label="Payment Mode"
                value={form.paymentMode}
                onChange={(e) => setForm((p) => ({ ...p, paymentMode: e.target.value }))}
              >
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </div>

            {/* Member Selection */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Member (Who paid / responsible)</label>
              <select
                value={form.memberId ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, memberId: e.target.value ? Number(e.target.value) : null }))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="">— No Member —</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Note / Description</label>
              <textarea
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 min-h-[80px]"
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Details of the expense..."
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Btn
                variant="secondary"
                className="flex-1"
                onClick={() => { setShowAddModal(false); setEditingExpense(null); setForm(emptyForm); }}
              >
                Cancel
              </Btn>
              <Btn
                variant="primary"
                className="flex-1 !bg-amber-400 hover:!bg-amber-500 border-none"
                onClick={handleSubmit}
              >
                {editingExpense ? "Update Expense" : "Add Expense"}
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteConfirmId !== null && (
        <Modal title="Confirm Delete" onClose={() => setDeleteConfirmId(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete this expense? This action cannot be undone.</p>
            <div className="flex gap-3">
              <Btn variant="secondary" className="flex-1" onClick={() => setDeleteConfirmId(null)}>Cancel</Btn>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-all text-sm"
              >
                🗑 Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}