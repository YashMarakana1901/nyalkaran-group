"use client";

import { useState } from "react";
import { Badge, Modal, Btn, Input, Select, ProgressBar, SectionHeader } from "../components/UI";
import { fmt, calcOutstanding, calcMonthlyInterest, today, getInterestRate, calcPaidEmis } from '@/utils/data';

type Loan = {
  id: number;
  memberId: number;
  amount: number;
  date: string;
  startDate?: string;   // Added to match API
  status: "active" | "closed";
  interestRate: number;
  emiAmount: number;
  paidEmis: number;
};

type Member = {
  id: number;
  name: string;
  monthlyContrib?: number;
  active?: boolean;
};

type FormState = {
  memberId: string;
  amount: string;
  emiAmount: number;
  date: string;
};

type EditFormState = Partial<Loan> & { date?: string };

interface LoansPageProps {
  members: Member[];
  loans: Loan[];
  setLoans: (updater: any) => void;
  onDelete?: (id: number) => void;
  onRecordEmi?: (id: number) => void;
  contributions?: any[];
}

export default function LoansPage({ members, loans, setLoans, onDelete, onRecordEmi, contributions = [] }: LoansPageProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [emiTarget, setEmiTarget] = useState<Loan | null>(null);
  const [editTarget, setEditTarget] = useState<Loan | null>(null);
  const [form, setForm] = useState<FormState | any>({ memberId: "", amount: "", emiAmount: 2000, date: today() });
  const [editForm, setEditForm] = useState<EditFormState>({});

  const calcDefaultEmi = (amount: number): number => {
    return amount >= 50000 ? 4000 : 2000;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const amt = Number(e.target.value);
    setForm((p: any) => ({
      ...p,
      amount: e.target.value,
      emiAmount: amt > 0 ? calcDefaultEmi(amt) : p.emiAmount,
    }));
  };

  const f = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((p: any) => ({ ...p, [k]: e.target.value }));

  const ef = (k: keyof EditFormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setEditForm(p => ({ ...p, [k]: e.target.value }));

  const addLoan = () => {
    const amt = Number(form.amount), emi = Number(form.emiAmount);
    if (!form.memberId || !amt || !emi) return;
    setLoans((p: any) => [...p, {
      id: Date.now(),
      memberId: Number(form.memberId),
      amount: amt,
      date: form.date,
      status: "active",
      interestRate: getInterestRate(form.date || today()),
      emiAmount: emi,   // user can still override
      paidEmis: 0
    }]);
    setForm({ memberId: "", amount: "", emiAmount: 2000, date: today() });
    setAddOpen(false);
  };

  const recordEmi = (id: number) => {
    const updater = (p: Loan[]) => p.map(l => {
      if (l.id !== id) return l;
      const newPaid = l.paidEmis + 1;
      return {
        ...l,
        paidEmis: newPaid,
        status: (calcOutstanding({ ...l, paidEmis: newPaid }) <= 0 ? "closed" : "active") as "active" | "closed"
      };
    });
  
    // Use parent handler if provided (triggers save), else fallback to local
    if (onRecordEmi) {
      onRecordEmi(id);
    } else {
      setLoans(updater);
    }
    setEmiTarget(null);
  };

  const saveEdit = () => {
    setLoans((p: any) => p.map((l: any) => l.id === editTarget?.id ? {
      ...l,
      amount: Number(editForm.amount),
      emiAmount: Number(editForm.emiAmount),
      interestRate: Number(editForm.interestRate),
      date: editForm.date || l.date,
      paidEmis: Number(editForm.paidEmis),
    } : l));
    setEditTarget(null);
  };

  const selectedMember = members.find(m => m.id == Number(form.memberId));
  const currentRate = getInterestRate(form.date || today());
  const estInterest = Number(form.amount) > 0 ? Math.round(Number(form.amount) * (currentRate / 100)) : 0;
  const estTotal = (selectedMember?.monthlyContrib || 0) + Number(form.emiAmount || 0) + estInterest;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-500 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
          💡 Member pays: <strong>Contribution + EMI + Monthly Interest</strong> each month
        </div>
        <Btn onClick={() => setAddOpen(true)}>+ Issue Loan</Btn>
      </div>

      {/* Loan Cards */}
      <div className="space-y-4">
        {loans.map(l => {
          const m = members.find(x => Number(x.id) === Number(l.memberId));
          // Calculate paid EMIs from contributions history
          const paidEmis = contributions.length > 0 
            ? calcPaidEmis(l, contributions) 
            : (l.paidEmis || 0);

          const outstanding = calcOutstanding({ ...l, paidEmis });
          const monthlyInt = calcMonthlyInterest(l);
          const memberContrib = Number(m?.monthlyContrib) || 0;
          const totalMonthly = memberContrib + Number(l.emiAmount) + monthlyInt;
          const totalMonths = Number(l.emiAmount) > 0 ? Math.ceil(Number(l.amount) / Number(l.emiAmount)) : 0;
          const pct = Number(l.amount) > 0 ? Math.min(100, Math.round((1 - outstanding / Number(l.amount)) * 100)) : 0;


          return (
            <div key={l.id} className={`bg-white rounded-2xl shadow-sm border p-5 ${l.status === "active" ? "border-l-4 border-l-amber-400" : "opacity-80"}`}>
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center">{m?.name?.[0]}</div>
                    <span className="font-bold text-gray-800 text-base">{m?.name}</span>
                    <Badge text={l.status} color={l.status === "active" ? "amber" : "green"} />
                  </div>
                  <div className="text-xs text-gray-400">Issued {l.startDate || l.date} · {getInterestRate(l.startDate || l.date || today())}%/month interest</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-2xl font-black text-gray-800">{fmt(l.amount)}</div>
                    <div className="text-xs text-gray-400">loan amount</div>
                  </div>
                  <button onClick={() => { setEditForm({ ...l }); setEditTarget(l); }}
                    className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 font-medium">✏️
                  </button>
                  {onDelete && (
                    <button
                      onClick={() => {
                        if (confirm(`Delete loan for ${m?.name}? This cannot be undone.`)) {
                          onDelete(l.id);
                        }
                      }}
                      className="text-xs px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {[
                  { label: "Outstanding", val: fmt(outstanding), col: "text-amber-600" },
                  { label: "EMIs Paid", val: `${paidEmis} / ${totalMonths}`, col: "text-emerald-600" },
                  { label: "EMI Amount", val: fmt(l.emiAmount), col: "text-indigo-600" },
                  { label: "Interest/mo", val: fmt(monthlyInt), col: "text-rose-600" },
                ].map(s => (
                  <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center">
                    <div className={`font-bold text-sm ${s.col}`}>{s.val}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Monthly breakdown */}
              {l.status === "active" && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mb-4">
                  <div className="text-xs font-semibold text-amber-700 mb-2">📋 Monthly Payment — {m?.name}</div>
                  <div className="flex flex-wrap gap-2 text-xs text-center">
                    <div className="flex-1 min-w-0 bg-white rounded-lg px-3 py-2">
                      <div className="font-bold text-emerald-600">{fmt(memberContrib)}</div>
                      <div className="text-gray-400">Contribution</div>
                    </div>
                    <div className="flex items-center text-gray-300">+</div>
                    <div className="flex-1 min-w-0 bg-white rounded-lg px-3 py-2">
                      <div className="font-bold text-indigo-600">{fmt(l.emiAmount)}</div>
                      <div className="text-gray-400">EMI</div>
                    </div>
                    <div className="flex items-center text-gray-300">+</div>
                    <div className="flex-1 min-w-0 bg-white rounded-lg px-3 py-2">
                      <div className="font-bold text-rose-600">{fmt(monthlyInt)}</div>
                      <div className="text-gray-400">Interest</div>
                    </div>
                    <div className="flex items-center text-gray-300">=</div>
                    <div className="flex-1 min-w-0 bg-amber-400 rounded-lg px-3 py-2">
                      <div className="font-black text-slate-900">{fmt(totalMonthly)}</div>
                      <div className="text-amber-800">Total Due</div>
                    </div>
                  </div>
                </div>
              )}

              <ProgressBar pct={pct} label="Repayment Progress" sub={`${pct}%`} />

              {l.status === "active" && (
                <button onClick={() => setEmiTarget(l)}
                  className="mt-3 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-100 border border-emerald-200 transition-all">
                  Record EMI Payment
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Loan Modal */}
      {addOpen && (
        <Modal title="Issue New Loan" onClose={() => setAddOpen(false)}>
          <div className="space-y-3">
            <Select label="Member" value={form.memberId} onChange={f("memberId")}>
              <option value="">Select member…</option>
              {members.filter(m => m.active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
            <Input
              label="Loan Amount (₹)"
              type="number"
              value={form.amount}
              onChange={handleAmountChange}   // ← change this
              placeholder="e.g. 30000"
            />
            <Input label="EMI Amount (₹/month)" type="number" value={form.emiAmount} onChange={f("emiAmount")}
              hint="Principal repayment only. Interest is charged separately on remaining balance." />
            <Input label="Issue Date" type="date" value={form.date} onChange={f("date")} />

            {form.amount > 0 && form.memberId && (
              <div className="bg-amber-50 rounded-xl p-3 text-xs space-y-1 text-amber-800">
                <div className="font-semibold mb-1">Estimated Month 1 Payment:</div>
                <div className="flex justify-between"><span>Contribution</span><span>{fmt(selectedMember?.monthlyContrib || 0)}</span></div>
                <div className="flex justify-between"><span>EMI</span><span>{fmt(Number(form.emiAmount))}</span></div>
                <div className="flex justify-between"><span>Est. Interest</span><span>{fmt(estInterest)}</span></div>
                <div className="flex justify-between font-bold border-t border-amber-200 pt-1 mt-1"><span>Total</span><span>{fmt(estTotal)}</span></div>
              </div>
            )}
            <div className="flex gap-3 pt-1">
              <Btn onClick={addLoan} className="flex-1 py-2.5 text-center">Issue Loan</Btn>
              <Btn variant="secondary" onClick={() => setAddOpen(false)} className="flex-1 py-2.5 text-center">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Record EMI Modal */}
      {emiTarget && (
        <Modal title="Record EMI Payment" onClose={() => setEmiTarget(null)}>
          <div className="space-y-4">
            <div className="bg-emerald-50 rounded-xl p-4 space-y-2 text-sm">
              <div className="font-bold text-gray-800 mb-2">{members.find(m => Number(m.id) === Number(emiTarget.memberId))?.name}</div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">EMI Amount: </span><span className="font-bold">{fmt(emiTarget.emiAmount)}</span></div>
                <div><span className="text-gray-500">Interest: </span><span className="font-bold text-rose-600">{fmt(calcMonthlyInterest(emiTarget))}</span></div>
                <div><span className="text-gray-500">Outstanding: </span><span className="font-bold text-amber-600">{fmt(calcOutstanding(emiTarget))}</span></div>
                <div><span className="text-gray-500">After EMI: </span><span className="font-bold text-emerald-600">{fmt(Math.max(0, calcOutstanding({ ...emiTarget, paidEmis: emiTarget.paidEmis + 1 })))}</span></div>
              </div>
            </div>
            <div className="flex gap-3">
              <Btn variant="emerald" onClick={() => recordEmi(emiTarget.id)} className="flex-1 py-2.5 text-center">✓ Confirm EMI #{emiTarget.paidEmis + 1} Paid</Btn>
              <Btn variant="secondary" onClick={() => setEmiTarget(null)} className="flex-1 py-2.5 text-center">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Loan Modal */}
      {editTarget && (
        <Modal title={`Edit Loan — ${members.find(m => Number(m.id) === Number(editTarget.memberId))?.name}`} onClose={() => setEditTarget(null)}>
          <div className="space-y-3">
            {(["amount", "emiAmount", "interestRate", "paidEmis", "date"] as (keyof EditFormState)[]).map(k => (
              <Input key={k} label={k} type={typeof editForm[k] === 'number' ? "number" : "date"} value={editForm[k] || ""} onChange={ef(k)} />
            ))}
            <div className="flex gap-3 pt-1">
              <Btn onClick={saveEdit} className="flex-1 py-2.5 text-center">Save Changes</Btn>
              <Btn variant="secondary" onClick={() => setEditTarget(null)} className="flex-1 py-2.5 text-center">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
