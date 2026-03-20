"use client";

import React, { useState } from "react";
import { Badge, Modal, Btn, SectionHeader } from '@/app/components/UI';
import { fmt, monthName, calcOutstanding, calcMonthlyInterest, today } from '@/utils/data';

interface Member {
  id: number;
  name: string;
  active: boolean;
  monthlyContrib: number;
}

interface Contribution {
  id: number;
  memberId: number;
  month: string;
  amount: number;
  paid: boolean;
  paidDate: string | null;
}

interface Loan {
  id: number;
  memberId: number;
  status: "active" | "closed";
  emiAmount: number;
  amount: number;
  interestRate: number;
  paidEmis: number;
  date: string;
}

interface PaymentData {
  member: Member;
  contrib: Contribution | undefined;
  loan: Loan | undefined;
  interest: number;
  totalDue: number;
  contribPaid: boolean;
}

interface MonthlyPaymentsPageProps {
  members: Member[];
  contributions: Contribution[];
  setContributions: React.Dispatch<React.SetStateAction<Contribution[]>>;
  loans: Loan[];
  setLoans: React.Dispatch<React.SetStateAction<Loan[]>>;
}

export default function MonthlyPaymentsPage({
  members,
  contributions,
  setContributions,
  loans,
  setLoans,
}: MonthlyPaymentsPageProps) {
  const months = [...new Set(contributions.map(c => c.month))].sort();
  const [selMonth, setSelMonth] = useState<string>(months[months.length - 1] || "");
  const [payModal, setPayModal] = useState<PaymentData | null>(null);
  const [customEmiAmt, setCustomEmiAmt] = useState<number>(0);

  const activeLoans = loans.filter(l => l.status === "active");

  const paymentData: PaymentData[] = members
    .filter(m => m.active)
    .map(m => {
      const contrib = contributions.find(c => c.memberId === m.id && c.month === selMonth);
      const loan = activeLoans.find(l => l.memberId === m.id);
      const interest = loan ? calcMonthlyInterest(loan) : 0;
      const totalDue = (contrib?.amount || m.monthlyContrib) + (loan ? loan.emiAmount + interest : 0);
      return { member: m, contrib, loan, interest, totalDue, contribPaid: contrib?.paid || false };
    });

  const unpaidCount = paymentData.filter(d => !d.contribPaid).length;
  const paidCount = paymentData.filter(d => d.contribPaid).length;
  const totalDueAll = paymentData.filter(d => !d.contribPaid).reduce((acc, d) => acc + d.totalDue, 0);

  const calcEmisFromAmount = (loan: Loan, paidAmount: number): number => {
    let balance = calcOutstanding(loan);
    let count = 0;
    let remaining = paidAmount;
    while (remaining > 0 && balance > 0) {
      const interest = Math.round(balance * (loan.interestRate / 100));
      const needed = loan.emiAmount + interest;
      if (remaining >= needed) {
        remaining -= needed;
        balance = Math.round(balance + interest - loan.emiAmount);
        count++;
      } else break;
    }
    return Math.max(1, count);
  };

  const openPayModal = (d: PaymentData) => {
    setCustomEmiAmt(d.loan ? d.loan.emiAmount : 0);
    setPayModal(d);
  };

  const confirmPayment = (data: PaymentData) => {
    if (data.contrib && !data.contrib.paid) {
      setContributions(prev =>
        prev.map(c => c.id === data.contrib!.id ? { ...c, paid: true, paidDate: today() } : c)
      );
    }
    if (data.loan) {
      const emisCount = customEmiAmt > data.loan.emiAmount
        ? calcEmisFromAmount(data.loan, customEmiAmt)
        : 1;
      setLoans(prev =>
        prev.map(l => {
          if (l.id !== data.loan!.id) return l;
          const newPaid = l.paidEmis + emisCount;
          return {
            ...l,
            paidEmis: newPaid,
            status: calcOutstanding({ ...l, paidEmis: newPaid }) <= 0 ? "closed" : "active",
          };
        })
      );
    }
    setPayModal(null);
  };

  const markAllPaid = () => {
    const unpaid = paymentData.filter(d => !d.contribPaid && d.contrib && !d.loan);
    const unpaidIds = unpaid.map(d => d.contrib!.id);
    if (unpaidIds.length > 0) {
      setContributions(prev =>
        prev.map(c => unpaidIds.includes(c.id) ? { ...c, paid: true, paidDate: today() } : c)
      );
    }
  };

  const previewOutstanding = payModal?.loan
    ? (() => {
        const emisCount = customEmiAmt > payModal.loan!.emiAmount
          ? calcEmisFromAmount(payModal.loan!, customEmiAmt)
          : 1;
        return Math.max(0, calcOutstanding({ ...payModal.loan!, paidEmis: payModal.loan!.paidEmis + emisCount }));
      })()
    : 0;

  return (
    <div className="space-y-4">

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 font-medium">Month:</span>
          <select
            value={selMonth}
            onChange={e => setSelMonth(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
          >
            {months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
        </div>

        {/* Summary chips */}
        <div className="flex items-center gap-2 text-xs">
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg font-semibold">
            ✓ {paidCount} paid
          </span>
          <span className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg font-semibold">
            ⏳ {unpaidCount} pending · {fmt(totalDueAll)}
          </span>
          {unpaidCount > 0 && (
            <button
              onClick={markAllPaid}
              className="bg-slate-800 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-slate-700 transition-all"
            >
              ✓ Mark All Paid
            </button>
          )}
        </div>
      </div>

      {/* Unified table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {["#", "Member", "Contribution", "EMI", "Interest", "Total Due", "Balance", "Status", "Action"].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paymentData.map((d, idx) => {
                const outstanding = d.loan ? calcOutstanding(d.loan) : null;
                const afterEmi = d.loan
                  ? Math.max(0, calcOutstanding({ ...d.loan, paidEmis: d.loan.paidEmis + 1 }))
                  : null;

                return (
                  <tr
                    key={d.member.id}
                    className={`border-b last:border-0 border-gray-100 transition-colors
                      ${d.contribPaid ? "bg-emerald-50/20 hover:bg-emerald-50/40" : "hover:bg-gray-50/60"}
                      ${d.loan ? "border-l-2 border-l-amber-300" : ""}
                    `}
                  >
                    {/* # */}
                    <td className="px-3 py-3 text-gray-400 text-xs">{idx + 1}</td>

                    {/* Member */}
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full text-white font-bold flex items-center justify-center text-xs flex-shrink-0
                          ${d.loan ? "bg-amber-500" : "bg-emerald-600"}`}>
                          {d.member.name[0]}
                        </div>
                        <div>
                          <div className="font-medium text-gray-800 whitespace-nowrap">{d.member.name}</div>
                          {d.loan && <div className="text-xs text-amber-500">has loan</div>}
                        </div>
                      </div>
                    </td>

                    {/* Contribution */}
                    <td className="px-3 py-3 text-emerald-600 font-medium">
                      {fmt(d.contrib?.amount || d.member.monthlyContrib)}
                    </td>

                    {/* EMI */}
                    <td className="px-3 py-3">
                      {d.loan
                        ? <span className="text-indigo-600 font-medium">{fmt(d.loan.emiAmount)}</span>
                        : <span className="text-gray-300 text-xs">—</span>
                      }
                    </td>

                    {/* Interest */}
                    <td className="px-3 py-3">
                      {d.loan
                        ? <span className="text-rose-600 font-medium">{fmt(d.interest)}</span>
                        : <span className="text-gray-300 text-xs">—</span>
                      }
                    </td>

                    {/* Total Due */}
                    <td className="px-3 py-3">
                      <span className={`font-black text-sm px-2 py-1 rounded-lg
                        ${d.loan ? "bg-amber-100 text-amber-900" : "text-gray-700"}`}>
                        {fmt(d.totalDue)}
                      </span>
                    </td>

                    {/* Loan Balance */}
                    <td className="px-3 py-3 text-xs">
                      {outstanding !== null ? (
                        <div>
                          <div className="font-semibold text-amber-700">{fmt(outstanding)}</div>
                          <div className="text-emerald-600">→ {fmt(afterEmi!)} after</div>
                        </div>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3">
                      <Badge text={d.contribPaid ? "Paid" : "Pending"} color={d.contribPaid ? "green" : "red"} />
                    </td>

                    {/* Action */}
                    <td className="px-3 py-3">
                      {!d.contribPaid && d.contrib ? (
                        d.loan ? (
                          <Btn onClick={() => openPayModal(d)} className="text-xs px-3 py-1.5 whitespace-nowrap">
                            Record
                          </Btn>
                        ) : (
                          <button
                            onClick={() => setContributions(prev =>
                              prev.map(c => c.id === d.contrib!.id ? { ...c, paid: true, paidDate: today() } : c)
                            )}
                            className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-medium transition-all whitespace-nowrap"
                          >
                            Mark Paid
                          </button>
                        )
                      ) : d.contribPaid && d.contrib ? (
                        <button
                          onClick={() => setContributions(prev =>
                            prev.map(c => c.id === d.contrib!.id ? { ...c, paid: false, paidDate: null } : c)
                          )}
                          className="text-xs px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-all"
                        >
                          Undo
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Footer totals */}
            <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-sm">
              <tr>
                <td colSpan={2} className="px-3 py-3">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Totals</span>
                </td>
                <td className="px-3 py-3 font-bold text-emerald-600">
                  {fmt(paymentData.reduce((acc, d) => acc + (d.contrib?.amount || d.member.monthlyContrib), 0))}
                </td>
                <td className="px-3 py-3 font-bold text-indigo-600">
                  {fmt(paymentData.reduce((acc, d) => acc + (d.loan?.emiAmount || 0), 0))}
                </td>
                <td className="px-3 py-3 font-bold text-rose-600">
                  {fmt(paymentData.reduce((acc, d) => acc + d.interest, 0))}
                </td>
                <td className="px-3 py-3 font-black text-amber-700">
                  {fmt(paymentData.reduce((acc, d) => acc + d.totalDue, 0))}
                </td>
                <td className="px-3 py-3 font-bold text-amber-600">
                  {fmt(activeLoans.reduce((acc, l) => acc + calcOutstanding(l), 0))}
                </td>
                <td className="px-3 py-3 text-xs text-gray-500">
                  {paidCount}/{paymentData.length} paid
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Confirm Payment Modal */}
      {payModal && (
        <Modal title="Confirm Monthly Payment" onClose={() => setPayModal(null)}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 font-black flex items-center justify-center text-lg">
                {payModal.member.name[0]}
              </div>
              <div>
                <div className="font-bold text-gray-800">{payModal.member.name}</div>
                <div className="text-xs text-gray-400">{monthName(selMonth)}</div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl overflow-hidden text-sm">
              <div className="px-4 py-3 flex justify-between border-b">
                <span className="text-gray-600">Contribution</span>
                <span className="font-semibold text-emerald-600">
                  {fmt(payModal.contrib?.amount || payModal.member.monthlyContrib)}
                </span>
              </div>
              {payModal.loan && (
                <>
                  <div className="px-4 py-3 flex justify-between items-center border-b">
                    <div>
                      <span className="text-gray-600">EMI Amount Received</span>
                      <div className="text-xs text-gray-400">
                        Standard: {fmt(payModal.loan.emiAmount)} · Outstanding: {fmt(calcOutstanding(payModal.loan))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-400">₹</span>
                      <input
                        type="number"
                        value={customEmiAmt || ""}
                        onChange={e => setCustomEmiAmt(Number(e.target.value) || 0)}
                        className="border border-indigo-200 rounded-lg px-2 py-1 w-28 text-sm font-semibold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        placeholder={String(payModal.loan.emiAmount)}
                      />
                    </div>
                  </div>
                  <div className="px-4 py-3 flex justify-between border-b">
                    <div>
                      <span className="text-gray-600">Interest ({payModal.loan.interestRate}%)</span>
                      <div className="text-xs text-gray-400">on {fmt(calcOutstanding(payModal.loan))}</div>
                    </div>
                    <span className="font-semibold text-rose-600">{fmt(payModal.interest)}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between border-b bg-indigo-50/50">
                    <span className="text-gray-600 text-xs">Outstanding after payment</span>
                    <span className="font-bold text-indigo-700">{fmt(previewOutstanding)}</span>
                  </div>
                </>
              )}
              <div className="px-4 py-3 flex justify-between bg-amber-50">
                <span className="font-bold">Total to Collect</span>
                <span className="font-black text-xl text-amber-700">
                  {fmt((payModal.contrib?.amount || payModal.member.monthlyContrib) + customEmiAmt + payModal.interest)}
                </span>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-600 space-y-0.5">
              {!payModal.contribPaid && <div>✓ Contribution marked PAID</div>}
              {payModal.loan && (
                <div>✓ EMI {fmt(customEmiAmt)} recorded · outstanding → {fmt(previewOutstanding)}</div>
              )}
            </div>

            <div className="flex gap-3">
              <Btn onClick={() => confirmPayment(payModal)} className="flex-1 py-3 text-center font-bold">
                ✓ Confirm Payment
              </Btn>
              <Btn variant="secondary" onClick={() => setPayModal(null)} className="flex-1 py-3 text-center">
                Cancel
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}