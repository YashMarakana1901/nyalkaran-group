"use client";

import React, { useState, useEffect } from "react";
import { fmt, today } from "@/utils/data";
import { Badge, Btn, Modal, Input, Select, SectionHeader, EmptyState } from "./UI";

interface Expense {
  id: number;
  amount: number;
  date: string;
  note: string;
  category: string;
}

interface ExpensesPageProps {
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  onSave?: () => void;
  saveStatus?: "idle" | "saving" | "saved" | "error";
}

export default function ExpensesPage({
  expenses,
  setExpenses,
  onSave,
  saveStatus
}: ExpensesPageProps) {
  const [activeTab, setActiveTab] = useState<"expenses" | "notes">("expenses");
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [newExpense, setNewExpense] = useState<Partial<Expense>>({
    amount: 0,
    date: today(),
    note: "",
    category: "General"
  });

  const CATEGORIES = ["General", "Office", "Refreshment", "Marketing", "Travel", "Salary", "Other"];

  const handleAddExpense = () => {
    if (!newExpense.amount || !newExpense.date) return;
    
    const entry: Expense = {
      id: Date.now(),
      amount: Number(newExpense.amount),
      date: newExpense.date || today(),
      note: newExpense.note || "",
      category: newExpense.category || "General"
    };

    setExpenses(prev => [entry, ...prev]);
    setShowAddModal(false);
    setNewExpense({ amount: 0, date: today(), note: "", category: "General" });
  };

  const removeExpense = (id: number) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const totalExpenses = expenses.reduce((acc, e) => acc + Number(e.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("expenses")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === "expenses" ? "bg-white text-slate-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            💸 Expenses
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === "notes" ? "bg-white text-slate-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            📝 Notes
          </button>
        </div>

        <div className="flex items-center gap-2">
          {saveStatus && saveStatus !== "idle" && (
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg border
              ${saveStatus === "saving" ? "bg-amber-50 text-amber-700 border-amber-200" : ""}
              ${saveStatus === "saved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : ""}
              ${saveStatus === "error" ? "bg-red-50 text-red-600 border-red-200" : ""}
            `}>
              {saveStatus === "saving" && "💾 Saving…"}
              {saveStatus === "saved" && "✓ Saved"}
              {saveStatus === "error" && "⚠ Save failed"}
            </span>
          )}
          {onSave && (
            <Btn onClick={onSave} disabled={saveStatus === "saving"}>💾 Save All</Btn>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-amber-400 text-white rounded-xl font-bold hover:bg-amber-500 transition-all shadow-sm text-sm"
          >
            + Add Expense
          </button>
        </div>
      </div>

      {activeTab === "expenses" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Total Expenses</div>
              <div className="text-2xl font-black text-slate-800">{fmt(totalExpenses)}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Entries</div>
              <div className="text-2xl font-black text-indigo-600">{expenses.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
              <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Avg per Entry</div>
              <div className="text-2xl font-black text-rose-600">{fmt(expenses.length ? totalExpenses / expenses.length : 0)}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {["Date", "Category", "Note", "Amount", "Action"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12">
                        <EmptyState icon="💸" title="No expenses recorded" sub="Add your first expense to track spending." />
                      </td>
                    </tr>
                  ) : (
                    expenses.map((e) => (
                      <tr key={e.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-600 font-medium whitespace-nowrap">{e.date}</td>
                        <td className="px-4 py-3">
                          <Badge text={e.category} color="indigo" />
                        </td>
                        <td className="px-4 py-3 text-gray-800 font-medium max-w-xs truncate" title={e.note}>
                          {e.note || "—"}
                        </td>
                        <td className="px-4 py-3 font-bold text-rose-600">{fmt(e.amount)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => removeExpense(e.id)}
                            className="text-red-400 hover:text-red-600 font-bold transition-all"
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
          <SectionHeader title="Quick Notes" sub="Store general reminders and observations here." />
          <div className="space-y-3">
             {expenses.filter(e => e.note).length === 0 ? (
               <EmptyState icon="📝" title="No notes found" sub="Notes attached to expenses will appear here." />
             ) : (
               expenses.filter(e => e.note).map(e => (
                 <div key={e.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                   <div className="flex justify-between items-start mb-2">
                     <Badge text={e.category} color="amber" />
                     <span className="text-xs text-gray-400 font-medium">{e.date}</span>
                   </div>
                   <p className="text-sm text-gray-700 font-medium leading-relaxed">{e.note}</p>
                 </div>
               ))
             )}
          </div>
        </div>
      )}

      {showAddModal && (
        <Modal title="Add New Expense" onClose={() => setShowAddModal(false)}>
          <div className="space-y-4">
            <Input
              label="Amount"
              type="number"
              value={newExpense.amount || ""}
              onChange={e => setNewExpense(prev => ({ ...prev, amount: Number(e.target.value) }))}
              placeholder="0.00"
            />
            <Input
              label="Date"
              type="date"
              value={newExpense.date}
              onChange={e => setNewExpense(prev => ({ ...prev, date: e.target.value }))}
            />
            <Select
              label="Category"
              value={newExpense.category}
              onChange={e => setNewExpense(prev => ({ ...prev, category: e.target.value }))}
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Note / Description</label>
              <textarea
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent min-h-[100px]"
                value={newExpense.note}
                onChange={e => setNewExpense(prev => ({ ...prev, note: e.target.value }))}
                placeholder="Details of the expense..."
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Btn variant="secondary" className="flex-1" onClick={() => setShowAddModal(false)}>Cancel</Btn>
              <Btn variant="primary" className="flex-1 !bg-amber-400 hover:!bg-amber-500 border-none" onClick={handleAddExpense}>Add Expense</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
