
"use client";
import React, { useState } from "react";
import { fmt, monthName, today, calcMonthlyInterest, calcOutstanding } from '@/utils/data';
import { Avatar, Badge, Btn } from "./UI";

// ─── TYPES ───────────────────────────────────────────────────────────────────────
interface Member {
  id: number;
  name: string;
  active: boolean;
  monthlyContrib: number;
}

interface Contribution {
  id: number;
  memberId: number;
  name?: string | null;   // ← add this
  month: string;
  amount: number;
  emi?: number;
  interest?: number;
  paid: boolean;
  paidDate: string | null;
}

interface Loan {
  id: number;
  memberId: number;
  status: "active" | "closed";
  emiAmount: number;
  interestRate: number;
}

interface AmtInputProps {
  value: number | null;
  onChange: (value: number) => void;
  colorClass?: string;
}

// ─── Simple always-visible amount input ───────────────────────────────────────
function AmtInput({ value, onChange, colorClass = "" }: AmtInputProps) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-gray-400 text-xs font-medium">₹</span>
      <input
        type="number"
        value={value || ""}
        onChange={e => onChange(Number(e.target.value) || 0)}
        placeholder="0"
        className={`border border-gray-200 rounded-lg px-2 py-1.5 w-24 text-sm font-semibold
          focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent
          hover:border-amber-300 transition-colors ${colorClass}`}
      />
    </div>
  );
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
interface ContributionsPageProps {
  members: Member[];
  contributions: Contribution[];
  setContributions: React.Dispatch<React.SetStateAction<Contribution[]>>;
  loans?: Loan[];
  setLoans?: React.Dispatch<React.SetStateAction<Loan[]>>;  // ← add
  onSave?: () => void;
  saveStatus?: "idle" | "saving" | "saved" | "error";
}

export default function ContributionsPage({
  members,
  contributions,
  setContributions,
  loans = [],
  setLoans,
  onSave,
  saveStatus
}: ContributionsPageProps) {
  const months: string[] = [...new Set(contributions.map(c => c.month))].sort();
  const [selMonth, setSelMonth] = useState<string>(months[months.length - 1] || "");

  const monthContribs: Contribution[] = contributions.filter(c => c.month === selMonth);
  const activeLoans: Loan[] = loans.filter(l => l.status === "active");

  const updateField = (id: number, field: keyof Contribution, val: number | boolean | string | null) =>
    setContributions(prev =>
      prev.map(c =>
        c.id === id ? { ...c, [field]: val } : c
      )
    );

// Replace markPaid function:
const markPaid = (id: number) => {
  const contrib = contributions.find(c => c.id === id);
  
  // Mark contribution paid
  setContributions(prev =>
    prev.map(c => c.id === id ? { ...c, paid: true, paidDate: today() } : c)
  );

  // If this member has an active loan, increment paidEmis
  if (contrib && setLoans) {
    const loan = activeLoans.find(l => l.memberId === contrib.memberId);
    if (loan) {
      setLoans(prev => prev.map(l => {
        if (l.id !== loan.id) return l;
        const newPaid = l.paidEmis + 1;
        return {
          ...l,
          paidEmis: newPaid,
          status: calcOutstanding({ ...l, paidEmis: newPaid }) <= 0 ? "closed" : "active",
        };
      }));
    }
  }
};
  const markUnpaid = (id: number) =>
    setContributions(prev =>
      prev.map(c =>
        c.id === id ? { ...c, paid: false, paidDate: null } : c
      )
    );

  const addMonth = () => {
    const next: string | null = prompt("Enter month (YYYY-MM):");
    if (!next || !/^\d{4}-\d{2}$/.test(next)) {
      return alert("Use format YYYY-MM");
    }
    if (contributions.some(c => c.month === next)) {
      return alert("Month already exists");
    }

    const newEntries: Contribution[] = members
      .filter(m => m.active)
      .map((m, i) => {
        const loan = activeLoans.find(l => l.memberId === m.id);
        return {
          id: Date.now() + i,
          memberId: m.id,
          name: m.name,
          month: next,
          amount: m.monthlyContrib,
          emi: loan ? loan.emiAmount : 0,
          interest: loan ? calcMonthlyInterest(loan) : 0,
          paid: false,
          paidDate: null,
        };
      });

    setContributions(prev => [...prev, ...newEntries]);
    setSelMonth(next);
  };

  const sum = (rows: Contribution[], field: keyof Contribution): number =>
    rows.reduce((acc, c) => acc + (Number(c[field]) || 0), 0);

  const paidRows: Contribution[] = monthContribs.filter(c => c.paid);
  const pendingRows: Contribution[] = monthContribs.filter(c => !c.paid);
  const totalCollected: number = sum(paidRows, "amount") + sum(paidRows, "emi") + sum(paidRows, "interest");
  const totalPending: number = sum(pendingRows, "amount") + sum(pendingRows, "emi") + sum(pendingRows, "interest");
  const grandTotal: number = sum(monthContribs, "amount") + sum(monthContribs, "emi") + sum(monthContribs, "interest");
  const totalInterest: number = sum(monthContribs, "interest");

  return (
    <div className="space-y-4">
      {/* Top bar */} 
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 font-medium">Month:</span>
          <select
            value={selMonth}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelMonth(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
          >
            {months.map(m => (
              <option key={m} value={m}>{monthName(m)}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {/* Save status */}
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
            <button
              onClick={onSave}
              disabled={saveStatus === "saving"}
              className="text-sm px-4 py-2 bg-slate-800 text-white rounded-xl font-semibold hover:bg-slate-700 disabled:opacity-50 transition-all"
            >
              💾 Save
            </button>
          )}
          <Btn onClick={addMonth}>+ New Month</Btn>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
          <div className="text-emerald-700 font-black text-lg">{fmt(totalCollected)}</div>
          <div className="text-xs text-emerald-600">{paidRows.length} members paid</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
          <div className="text-red-600 font-black text-lg">{fmt(totalPending)}</div>
          <div className="text-xs text-red-500">{pendingRows.length} pending</div>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
          <div className="text-rose-700 font-black text-lg">{fmt(totalInterest)}</div>
          <div className="text-xs text-rose-500">interest this month</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
          <div className="text-slate-700 font-black text-lg">{fmt(grandTotal)}</div>
          <div className="text-xs text-slate-500">grand total</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["#", "Member", "Contribution", "EMI Received", "Interest Received", "Total", "Status", "Paid Date", "Action"].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {monthContribs.map((c, idx) => {
                const m: Member | undefined = members.find(x => x.id === c.memberId);
                const loan: Loan | undefined = activeLoans.find(l => l.memberId === c.memberId);
                const rowTotal: number = (c.amount || 0) + (c.emi || 0) + (c.interest || 0);

                return (
                  <tr
                    key={c.id}
                    className={`border-b last:border-0 border-gray-200 transition-colors
                      ${c.paid ? "bg-emerald-50/20 hover:bg-emerald-50/40" : "hover:bg-gray-50/60"}`}
                  >
                    <td className="px-3 py-2.5 text-gray-400 text-xs">{idx + 1}</td>

                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar name={m?.name ?? ""} />
                        <div>
                          <div className="font-medium text-gray-800 whitespace-nowrap">{m?.name}</div>
                          {loan && <div className="text-xs text-amber-500">has loan</div>}
                        </div>
                      </div>
                    </td>

                    {/* Contribution input */}
                    <td className="px-3 py-2.5">
                      <AmtInput
                        value={c.amount}
                        onChange={val => updateField(c.id, "amount", val)}
                      />
                    </td>

                    {/* EMI input — loan members only */}
                    <td className="px-3 py-2.5">
                      {loan
                        ? <AmtInput
                          value={c.emi ?? null}
                          onChange={val => updateField(c.id, "emi", val)}
                          colorClass="text-indigo-600"
                        />
                        : <span className="text-gray-300 text-xs pl-2">—</span>
                      }
                    </td>

                    {/* Interest input — loan members only */}
                    <td className="px-3 py-2.5">
                      {loan
                        ? <AmtInput
                          value={c.interest !== undefined ? c.interest : null}
                          onChange={val => updateField(c.id, "interest", val)}
                          colorClass="text-rose-600"
                        />
                        : <span className="text-gray-300 text-xs pl-2">—</span>
                      }
                    </td>

                    {/* Row total */}
                    <td className="px-3 py-2.5">
                      <span className={`font-black text-sm ${rowTotal > (c.amount || 0) ? "text-amber-700" : "text-gray-700"}`}>
                        {fmt(rowTotal)}
                      </span>
                    </td>

                    <td className="px-3 py-2.5">
                      <Badge text={c.paid ? "Paid" : "Pending"} color={c.paid ? "green" : "red"} />
                    </td>

                    <td className="px-3 py-2.5 text-xs text-gray-400 whitespace-nowrap">{c.paidDate || "—"}</td>

                    <td className="px-3 py-2.5">
                      {!c.paid
                        ? <button
                          onClick={() => markPaid(c.id)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition-all whitespace-nowrap"
                        >
                          Mark Paid
                        </button>
                        : <button
                          onClick={() => markUnpaid(c.id)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium transition-all whitespace-nowrap"
                        >
                          Undo
                        </button>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Footer totals */}
            {monthContribs.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-sm">
                <tr>
                  <td className="px-3 py-3" colSpan={2}>
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Totals</span>
                  </td>
                  <td className="px-3 py-3 font-bold text-gray-700">{fmt(sum(monthContribs, "amount"))}</td>
                  <td className="px-3 py-3 font-bold text-indigo-600">{fmt(sum(monthContribs, "emi"))}</td>
                  <td className="px-3 py-3 font-bold text-rose-600">{fmt(sum(monthContribs, "interest"))}</td>
                  <td className="px-3 py-3 font-black text-amber-700">{fmt(grandTotal)}</td>
                  <td className="px-3 py-3 text-xs text-gray-500">{paidRows.length}/{monthContribs.length} paid</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
