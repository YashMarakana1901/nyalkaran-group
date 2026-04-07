"use client";
import React, { useState } from "react";
import { fmt, monthName, today, calcMonthlyInterest, calcOutstanding, getInterestRate } from '@/utils/data';
import { Avatar, Badge, Btn } from "./UI";

interface Member {
  id: number;
  name: string;
  active: boolean;
  monthlyContrib: number;
}

interface Contribution {
  id: number;
  memberId: number;
  name?: string | null;
  month: string;
  amount: number;
  emi?: number;
  interest?: number;
  interestRate?: number;
  paid: boolean;
  paidDate: string | null;
}

interface Loan {
  id: number;
  memberId: number;
  status: "active" | "closed";
  emiAmount: number;
  interestRate: number;
  paidEmis: number;
  amount: number;
  startDate?: string;
  date?: string;
}

interface AmtInputProps {
  value: number | null;
  onChange: (value: number) => void;
  colorClass?: string;
}

function AmtInput({ value, onChange, colorClass = "" }: AmtInputProps) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-gray-400 text-xs font-medium">₹</span>
      <input
        type="number"
        value={value || ""}
        onChange={e => {
          const val = Number(e.target.value) || 0;
          onChange(Math.max(0, val));
        }}
        placeholder="0"
        className={`border border-gray-200 rounded-lg px-2 py-1.5 w-24 text-sm font-semibold
          focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent
          hover:border-amber-300 transition-colors ${colorClass}`}
      />
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface CollectionPortalProps {
  members: Member[];
  contributions: Contribution[];
  setContributions: React.Dispatch<React.SetStateAction<Contribution[]>>;
  loans?: Loan[];
  setLoans?: React.Dispatch<React.SetStateAction<Loan[]>>;
  onSave?: () => void;
  saveStatus?: "idle" | "saving" | "saved" | "error";
}

export default function CollectionPortal({
  members,
  contributions,
  setContributions,
  loans = [],
  setLoans,
  onSave,
  saveStatus
}: CollectionPortalProps) {

  const months: string[] = [...new Set(
    contributions.map(c => c.month).filter((m): m is string => !!m)
  )].sort();

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selMonth, setSelMonth] = useState<string>("");
  const activeMonth = selMonth || (months.includes(currentMonth) ? currentMonth : months[months.length - 1]) || "";

  // ── Modal state ──────────────────────────────────────────────────────────
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [newMonthYear, setNewMonthYear] = useState(new Date().getFullYear().toString());
  const [newMonthMonth, setNewMonthMonth] = useState(
    String(new Date().getMonth() + 1).padStart(2, "0")
  );
  const [addError, setAddError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  const monthContribs = contributions.filter(c => c.month === activeMonth);
  const activeLoans = loans.filter(l => (l.status ?? "active") === "active");

  const updateField = (id: number, field: keyof Contribution, val: number | boolean | string | null) =>
    setContributions(prev => prev.map(c => c.id === id ? { ...c, [field]: val } : c));

  const markPaid = (id: number) => {
    setContributions(prev =>
      prev.map(c => c.id === id ? { ...c, paid: true, paidDate: today() } : c)
    );
  };

  const markUnpaid = (id: number) =>
    setContributions(prev =>
      prev.map(c => c.id === id ? { ...c, paid: false, paidDate: null } : c)
    );

  // ── Add Month ─────────────────────────────────────────────────────────────
  const handleAddMonth = () => {
    const next = `${newMonthYear}-${newMonthMonth}`;
    if (contributions.some(c => c.month === next)) {
      setAddError("This month already exists.");
      return;
    }
    const base = Date.now();
    const newEntries: Contribution[] = members
      .filter(m => m.active)
      .map((m, i) => {
        const loan = activeLoans.find(l => 
            Number(l.memberId) === Number(m.id) && 
            next >= (l.startDate || l.date || "").slice(0, 7)
        );
        return {
          id: base + i,
          memberId: m.id,
          name: m.name,
          month: next,
          amount: m.monthlyContrib,
          emi: loan ? loan.emiAmount : 0,
          interest: loan ? calcMonthlyInterest(loan, next) : 0,
          interestRate: getInterestRate(next),
          paid: false,
          paidDate: null,
        };
      });
    setContributions(prev => [...prev, ...newEntries]);
    setSelMonth(next);
    setShowAddModal(false);
    setAddError("");
  };

  // ── Remove Month ──────────────────────────────────────────────────────────
  const handleRemoveMonth = () => {
    setContributions(prev => prev.filter(c => c.month !== activeMonth));
    const idx = months.indexOf(activeMonth);
    const fallback = months[idx - 1] || months[idx + 1] || "";
    setSelMonth(fallback);
    setShowRemoveModal(false);
    setConfirmRemove(false);
  };

  const sum = (rows: Contribution[], field: keyof Contribution): number =>
    rows.reduce((acc, c) => acc + (Number(c[field]) || 0), 0);

  const paidRows = monthContribs.filter(c => c.paid);
  const pendingRows = monthContribs.filter(c => !c.paid);
  const totalCollected = sum(paidRows, "amount") + sum(paidRows, "emi") + sum(paidRows, "interest");
  const totalPending = sum(pendingRows, "amount") + sum(pendingRows, "emi") + sum(pendingRows, "interest");
  const grandTotal = sum(monthContribs, "amount") + sum(monthContribs, "emi") + sum(monthContribs, "interest");

  const MONTHS = [
    { value: "01", label: "January" }, { value: "02", label: "February" },
    { value: "03", label: "March" },   { value: "04", label: "April" },
    { value: "05", label: "May" },     { value: "06", label: "June" },
    { value: "07", label: "July" },    { value: "08", label: "August" },
    { value: "09", label: "September"},{ value: "10", label: "October" },
    { value: "11", label: "November" },{ value: "12", label: "December" },
  ];
  const years = Array.from({ length: 10 }, (_, i) => String(2022 + i));

  return (
    <>
      {/* Add Month Modal */}
      {showAddModal && (
        <Modal title="Add New Month" onClose={() => { setShowAddModal(false); setAddError(""); }}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Month</label>
                <select
                  value={newMonthMonth}
                  onChange={e => { setNewMonthMonth(e.target.value); setAddError(""); }}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                >
                  {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Year</label>
                <select
                  value={newMonthYear}
                  onChange={e => { setNewMonthYear(e.target.value); setAddError(""); }}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                >
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 font-semibold">
              Preview: {MONTHS.find(m => m.value === newMonthMonth)?.label} {newMonthYear}
            </div>
            {addError && <p className="text-xs text-red-500 font-medium">{addError}</p>}
            <div className="flex gap-2">
              <Btn variant="secondary" onClick={() => setShowAddModal(false)} className="flex-1">Cancel</Btn>
              <Btn onClick={handleAddMonth} className="flex-1">+ Generate</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Remove Month Modal */}
      {showRemoveModal && (
        <Modal title="Delete Month" onClose={() => setShowRemoveModal(false)}>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
               Permanently delete records for <strong>{monthName(activeMonth)}</strong>?
            </div>
            <div className="flex gap-2">
              <Btn variant="secondary" onClick={() => setShowRemoveModal(false)} className="flex-1">Cancel</Btn>
              <Btn onClick={handleRemoveMonth} className="flex-1 bg-red-500 hover:bg-red-600">Delete</Btn>
            </div>
          </div>
        </Modal>
      )}

      <div className="space-y-4">
        {/* Header & Month Selector */}
        <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold">📅</div>
             <div>
                <h1 className="text-lg font-bold text-gray-800 leading-tight">Collection Portal</h1>
                <div className="flex items-center gap-2 mt-0.5">
                    <select
                    value={activeMonth}
                    onChange={e => setSelMonth(e.target.value)}
                    className="text-sm font-semibold text-amber-600 bg-amber-50 border-none rounded-lg py-1 px-2 focus:ring-0 cursor-pointer"
                    >
                    {months.map(m => (
                        <option key={m} value={m}>{monthName(m)}</option>
                    ))}
                    </select>
                </div>
             </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => setShowAddModal(true)} className="text-sm font-bold text-amber-600 hover:text-amber-700 px-3 py-2">+ Add Month</button>
            <Btn onClick={onSave} disabled={saveStatus === "saving"} className="px-6">
                {saveStatus === "saving" ? "Saving..." : "Save Changes"}
            </Btn>
          </div>
        </div>

        {/* Summary Chips */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Paid Amount</div>
                <div className="text-2xl font-black text-emerald-600">{fmt(totalCollected)}</div>
                <div className="text-[10px] text-emerald-500 font-bold mt-1 uppercase tracking-tight">{paidRows.length} Members Checked</div>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pending Amount</div>
                <div className="text-2xl font-black text-rose-600">{fmt(totalPending)}</div>
                <div className="text-[10px] text-rose-500 font-bold mt-1 uppercase tracking-tight">{pendingRows.length} Pending Collections</div>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Expected</div>
                <div className="text-2xl font-black text-slate-800">{fmt(grandTotal)}</div>
                <div className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-tight">For {monthName(activeMonth)}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Collection Rate</div>
                <div className="text-2xl font-black text-indigo-600">
                    {grandTotal > 0 ? Math.round((totalCollected / grandTotal) * 100) : 0}%
                </div>
                <div className="w-full bg-gray-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${grandTotal > 0 ? (totalCollected / grandTotal) * 100 : 0}%` }}></div>
                </div>
            </div>
        </div>

        {/* Collection Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["#", "Member", "Registration", "Loan EMI", "Interest", "Total Payable", "Collection Status", "Action"].map(h => (
                    <th key={h} className="px-4 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {monthContribs.map((c, idx) => {
                  const loan = activeLoans.find(l => 
                    Number(l.memberId) === Number(c.memberId) && 
                    c.month >= (l.startDate || l.date || "").slice(0, 7)
                  );
                  const rowTotal = (c.amount || 0) + (c.emi || 0) + (c.interest || 0);

                  return (
                    <tr key={c.id} className={`${c.paid ? "bg-emerald-50/20" : "hover:bg-gray-50/50"} transition-colors`}>
                      <td className="px-4 py-4 text-gray-300 font-bold text-xs">{idx + 1}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={c.name ?? ""} />
                          <div>
                            <div className="font-bold text-gray-800">{c.name}</div>
                            {loan && <div className="text-[10px] font-black text-amber-500 uppercase tracking-tight">Active Loan Member</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <AmtInput value={c.amount} onChange={val => updateField(c.id, "amount", val)} />
                      </td>
                      <td className="px-4 py-4">
                        {loan ? (
                          <AmtInput value={c.emi ?? 0} onChange={val => updateField(c.id, "emi", val)} colorClass="text-indigo-600 bg-indigo-50/30" />
                        ) : <span className="text-gray-200">—</span>}
                      </td>
                      <td className="px-4 py-4">
                        {loan ? (
                          <div className="flex flex-col">
                            <AmtInput value={c.interest ?? 0} onChange={val => updateField(c.id, "interest", val)} colorClass="text-rose-600 bg-rose-50/30" />
                            <span className="text-[10px] text-gray-400 mt-1 font-medium pl-1">{c.interestRate || getInterestRate(activeMonth)}% applied</span>
                          </div>
                        ) : <span className="text-gray-200">—</span>}
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-base font-black text-gray-800">{fmt(rowTotal)}</div>
                      </td>
                      <td className="px-4 py-4">
                         {c.paid ? (
                            <div className="flex flex-col">
                                <Badge text="Collected" color="green" />
                                <span className="text-[10px] text-gray-400 mt-1 font-bold">{c.paidDate}</span>
                            </div>
                         ) : <Badge text="Awaiting Payment" color="red" />}
                      </td>
                      <td className="px-4 py-4">
                        {c.paid ? (
                          <button onClick={() => markUnpaid(c.id)} className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-rose-600">↩ Undo</button>
                        ) : (
                          <button onClick={() => markPaid(c.id)} className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-xs font-black uppercase tracking-widest shadow-sm hover:bg-emerald-600 transform transition-transform active:scale-95">✓ Mark Paid</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
