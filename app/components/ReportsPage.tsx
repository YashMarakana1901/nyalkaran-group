"use client";

import React from "react";
import { Badge, StatCard, SectionHeader } from '@/app/components/UI';
import { fmt, calcOutstanding, calcMonthlyInterest, today, getInterestRate } from '@/utils/data';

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

interface ReportsPageProps {
  members: Member[];
  contributions: Contribution[];
  loans: Loan[];
}

export default function ReportsPage({ members, contributions, loans }: ReportsPageProps) {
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
        {/* Member Contributions */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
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

        {/* Loan Book */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
          <SectionHeader title="Loan Book" />
          <div className="space-y-3">
            {loans.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">No loans yet.</p>
            )}
            {loans.map(l => {
              const m = members.find(x => x.id === l.memberId);
              const out = calcOutstanding(l);
              const int = calcMonthlyInterest(l, currentMonth);
              return (
                <div key={l.id} className="py-2 border-b last:border-0">
                  <div className="flex justify-between items-start mb-1">
                    <div>
                      <div className="text-sm font-medium text-gray-800">{m?.name}</div>
                      <div className="text-xs text-gray-400">Issued {l.date} · {getInterestRate(currentMonth)}%/mo</div>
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