import React, { useState } from "react";
import { Badge, Modal, Btn, StatCard, SectionHeader, InfoRow } from '@/app/components/UI';
import { fmt, monthName, calcOutstanding, calcMonthlyInterest, today } from '@/utils/data';
// ─── TYPES ───────────────────────────────────────────────────────────────────────────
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

// ─── MONTHLY PAYMENTS PAGE ────────────────────────────────────────────────────────────
interface MonthlyPaymentsPageProps {
  members: Member[];
  contributions: Contribution[];
  setContributions: React.Dispatch<React.SetStateAction<Contribution[]>>;
  loans: Loan[];
  setLoans: React.Dispatch<React.SetStateAction<Loan[]>>;
}

export function MonthlyPaymentsPage({
  members,
  contributions,
  setContributions,
  loans,
  setLoans,
}: MonthlyPaymentsPageProps) {
  const months = [...new Set(contributions.map(c => c.month))].sort();
  const [selMonth, setSelMonth] = useState<string>(months[months.length - 1] || "");
  const [payModal, setPayModal] = useState<PaymentData | null>(null);

  const activeLoans = loans.filter(l => l.status === "active");

  const paymentData: PaymentData[] = members
    .filter(m => m.active)
    .map(m => {
      const contrib = contributions.find(c => c.memberId === m.id && c.month === selMonth);
      const loan = activeLoans.find(l => l.memberId === m.id);
      const interest = loan ? calcMonthlyInterest(loan, selMonth) : 0;
      const totalDue = (contrib?.amount || m.monthlyContrib) + (loan ? loan.emiAmount + interest : 0);
      return { member: m, contrib, loan, interest, totalDue, contribPaid: contrib?.paid || false };
    });

  const loanMembers = paymentData.filter(d => d.loan);
  const regularMembers = paymentData.filter(d => !d.loan);

  const confirmPayment = (data: any) => {
    if (data.contrib && !data.contrib.paid) {
      setContributions(prev =>
        prev.map(c =>
          c.id === data.contrib.id ? { ...c, paid: true, paidDate: today() } : c
        )
      );
    }
    if (data.loan) {
      setLoans(prev =>
        prev.map(l => {
          if (l.id !== data.loan.id) return l;
          const newPaid = l.paidEmis + 1;
          return {
            ...l,
            paidEmis: newPaid,
            status: calcOutstanding({
                ...l, paidEmis: newPaid,
                emiStart: "",
                emiEnd: ""
            }) <= 0 ? "closed" : "active"
          };
        })
      );
    }
    setPayModal(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500 font-medium">Month:</span>
        <select
          value={selMonth}
          onChange={(e) => setSelMonth(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
        >
          {months.map(m => (
            <option key={m} value={m}>{monthName(m)}</option>
          ))}
        </select>
      </div>

      {/* Loan members */}
      {loanMembers.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-4 border-b">
            <SectionHeader title="🏦 Members With Active Loans" sub="Contribution + EMI + Interest = Total Due" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-amber-50/40 border-b">
                <tr>
                  {["Member", "Contrib", "+ EMI", "+ Interest", "= Total Due", "Loan Balance", "Action"].map(h => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loanMembers.map(d => {
                  const after = Math.max(0, calcOutstanding({ ...d.loan!, paidEmis: d.loan!.paidEmis + 1 }));
                  return (
                    <tr key={d.member.id} className="border-b last:border-0 hover:bg-amber-50/30 transition-colors">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">{d.member.name[0]}</div>
                          <div>
                            <div className="font-medium text-gray-800">{d.member.name}</div>
                            {d.contribPaid && <div className="text-xs text-emerald-600">✓ contrib paid</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-emerald-600 font-medium">{fmt(d.contrib?.amount || d.member.monthlyContrib)}</td>
                      <td className="px-3 py-3 text-indigo-600 font-medium">{fmt(d.loan!.emiAmount)}</td>
                      <td className="px-3 py-3 text-rose-600 font-medium">{fmt(d.interest)}</td>
                      <td className="px-3 py-3">
                        <span className="bg-amber-100 text-amber-900 font-black px-3 py-1 rounded-lg text-xs">{fmt(d.totalDue)}</span>
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-500">
                        <div>{fmt(calcOutstanding(d.loan!))}</div>
                        <div className="text-emerald-600">→ {fmt(after)} after</div>
                      </td>
                      <td className="px-3 py-3">
                        <Btn onClick={() => setPayModal(d)} className="text-xs px-3 py-1.5 whitespace-nowrap">Record</Btn>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Regular members */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-4 border-b">
          <SectionHeader title="💰 Regular Members" sub="Monthly contribution only" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-emerald-50/40 border-b">
              <tr>
                {["Member", "Due Amount", "Status", "Action"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {regularMembers.map(d => (
                <tr key={d.member.id} className="border-b last:border-0 hover:bg-emerald-50/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">{d.member.name[0]}</div>
                      <span className="font-medium text-gray-800">{d.member.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-600">{fmt(d.contrib?.amount || d.member.monthlyContrib)}</td>
                  <td className="px-4 py-3"><Badge text={d.contribPaid ? "Paid" : "Pending"} color={d.contribPaid ? "green" : "red"} /></td>
                  <td className="px-4 py-3">
                    {!d.contribPaid && d.contrib
                      ? <button
                          onClick={() => setContributions(prev =>
                            prev.map(c =>
                              c.id === d.contrib!.id ? { ...c, paid: true, paidDate: today() } : c
                            )
                          )}
                          className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-medium transition-all"
                        >
                          Mark Paid
                        </button>
                      : d.contribPaid ? <span className="text-xs text-gray-400">✓ Done</span> : null
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Payment Modal */}
      {payModal && (
        <Modal title="Confirm Monthly Payment" onClose={() => setPayModal(null)}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 font-black flex items-center justify-center text-lg">{payModal.member.name[0]}</div>
              <div>
                <div className="font-bold text-gray-800">{payModal.member.name}</div>
                <div className="text-xs text-gray-400">{monthName(selMonth)}</div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl overflow-hidden text-sm">
              <div className="px-4 py-3 flex justify-between border-b">
                <span className="text-gray-600">Contribution</span>
                <span className="font-semibold text-emerald-600">{fmt(payModal.contrib?.amount || payModal.member.monthlyContrib)}</span>
              </div>
              {payModal.loan && (
                <>
                  <div className="px-4 py-3 flex justify-between border-b">
                    <div>
                      <span className="text-gray-600">EMI #{payModal.loan.paidEmis + 1}</span>
                      <div className="text-xs text-gray-400">outstanding {fmt(calcOutstanding(payModal.loan))} → {fmt(Math.max(0, calcOutstanding({ ...payModal.loan, paidEmis: payModal.loan.paidEmis + 1 })))} after</div>
                    </div>
                    <span className="font-semibold text-indigo-600">{fmt(payModal.loan.emiAmount)}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between border-b">
                    <div>
                      <span className="text-gray-600">Interest ({today().slice(0,7) >= "2026-04" ? "1.0" : "1.5"}%)</span>
                      <div className="text-xs text-gray-400">on {fmt(calcOutstanding(payModal.loan))}</div>
                    </div>
                    <span className="font-semibold text-rose-600">{fmt(payModal.interest)}</span>
                  </div>
                </>
              )}
              <div className="px-4 py-3 flex justify-between bg-amber-50">
                <span className="font-bold">Total to Collect</span>
                <span className="font-black text-xl text-amber-700">{fmt(payModal.totalDue)}</span>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-600 space-y-0.5">
              {!payModal.contribPaid && <div>✓ Contribution marked PAID</div>}
              {payModal.loan && <div>✓ EMI #{payModal.loan.paidEmis + 1} recorded</div>}
            </div>

            <div className="flex gap-3">
              <Btn onClick={() => confirmPayment(payModal)} className="flex-1 py-3 text-center font-bold">✓ Confirm {fmt(payModal.totalDue)}</Btn>
              <Btn variant="secondary" onClick={() => setPayModal(null)} className="flex-1 py-3 text-center">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── REPORTS PAGE ────────────────────────────────────────────────────────────────────
interface ReportsPageProps {
  members: Member[];
  contributions: Contribution[];
  loans: Loan[];
}

export function ReportsPage({ members, contributions, loans }: ReportsPageProps) {
  const totalCollected = contributions.filter(c => c.paid).reduce((acc, c) => acc + c.amount, 0);
  const activeLoans = loans.filter(l => l.status === "active");
  const closedLoans = loans.filter(l => l.status === "closed");
  const totalOut = activeLoans.reduce((acc, l) => acc + calcOutstanding(l), 0);
  const currentMonth = today().slice(0, 7);
  const totalMonthlyInt = activeLoans.reduce((acc, l) => acc + calcMonthlyInterest(l, currentMonth), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
        <StatCard icon="💵" label="Total Collected" value={fmt(totalCollected)} color="emerald" />
        <StatCard icon="🏦" label="Active Loans" value={activeLoans.length} sub={fmt(totalOut) + " outstanding"} color="amber" />
        <StatCard icon="✅" label="Closed Loans" value={closedLoans.length} color="indigo" />
        <StatCard icon="📈" label="Monthly Interest" value={fmt(totalMonthlyInt)} color="rose" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 border-gray-200">
          <SectionHeader title="Member Contributions" />
          <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
            {members.filter(m => m.active).map(m => {
              const paid = contributions.filter(c => c.memberId === m.id && c.paid);
              const pendingAmt = contributions.filter(c => c.memberId === m.id && !c.paid).reduce((acc, c) => acc + c.amount, 0);
              const paidAmt = paid.reduce((acc, c) => acc + c.amount, 0);
              return (
                <div key={m.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">{m.name[0]}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{m.name}</div>
                    <div className="text-xs text-gray-400">{fmt(m.monthlyContrib)}/mo · {paid.length} months paid</div>
                  </div>
                  <div className="text-right">
                    {paidAmt > 0 && <div className="text-sm font-semibold text-emerald-600">{fmt(paidAmt)}</div>}
                    {pendingAmt > 0 && <div className="text-xs text-red-500">{fmt(pendingAmt)} due</div>}
                    {paidAmt === 0 && pendingAmt === 0 && <div className="text-xs text-gray-300">—</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 border-gray-200">
          <SectionHeader title="Loan Book" />
          <div className="space-y-3">
            {loans.map(l => {
              const m = members.find(x => x.id === l.memberId);
              const out = calcOutstanding(l);
              const int = calcMonthlyInterest(l, currentMonth);
              return (
                <div key={l.id} className="py-2 border-b last:border-0">
                  <div className="flex justify-between items-start mb-1">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{m?.name}</div>
                      <div className="text-xs text-gray-400">Issued {l.date} · {l.interestRate}%/mo</div>
                    </div>
                    <Badge text={l.status} color={l.status === "active" ? "amber" : "green"} />
                  </div>
                  {l.status === "active" && (
                    <div className="grid grid-cols-3 gap-2 text-xs text-center bg-gray-50 rounded-lg p-2 mt-1">
                      <div><div className="font-semibold text-amber-600">{fmt(out)}</div><div className="text-gray-400">outstanding</div></div>
                      <div><div className="font-semibold text-indigo-600">{fmt(l.emiAmount)}</div><div className="text-gray-400">EMI</div></div>
                      <div><div className="font-semibold text-rose-600">{fmt(int)}</div><div className="text-gray-400">int/mo</div></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
