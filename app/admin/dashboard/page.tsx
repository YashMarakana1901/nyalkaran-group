"use client";

import { useState, useEffect } from "react";
import { StatCard, Badge, InfoRow, SectionHeader } from '@/app/components/UI';
import { fmt, calcOutstanding, calcMonthlyInterest, genContributions, INITIAL_MEMBERS, INITIAL_LOANS } from '@/utils/data';
import DashboardShell from "@/app/components/DashboardShell";

export default function AdminDashboard() {
    const [members, setMembers] = useState(INITIAL_MEMBERS);
    const [contributions, setContributions] = useState(() => genContributions(INITIAL_MEMBERS));
    const [loans, setLoans] = useState(INITIAL_LOANS);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            try {
                const [membersRes, contribRes, loansRes] = await Promise.all([
                    fetch("/api/members"),
                    fetch("/api/contributions"),
                    fetch("/api/loans"),
                ]);
                if (membersRes.ok) {
                    const data = await membersRes.json();
                    if (Array.isArray(data) && data.length > 0) setMembers(data);
                }
                if (contribRes.ok) {
                    const data = await contribRes.json();
                    if (Array.isArray(data) && data.length > 0) setContributions(data);
                }
                if (loansRes.ok) {
                    const data = await loansRes.json();
                    if (Array.isArray(data) && data.length > 0) setLoans(data);
                }
            } catch (err) {
                console.error("Failed to load dashboard data:", err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    const totalCollected = contributions.filter(c => c.paid).reduce(
        (acc, c) => acc + (c.amount || 0) + (c.emi || 0) + (c.interest || 0), 0
      );
    const activeLoans = loans.filter((l: any) => l.status === "active");
    const totalLoanOut = activeLoans.reduce((acc: number, l: any) => acc + calcOutstanding(l), 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const totalMonthlyInterest = activeLoans.reduce((acc: number, l: any) => acc + calcMonthlyInterest(l, currentMonth), 0);
    const pendingAmt = contributions.filter(c => !c.paid).reduce((acc, c) => acc + c.amount, 0);
    const pendingCount = contributions.filter(c => !c.paid).length;
    const availableBalance = totalCollected - totalLoanOut;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <DashboardShell>
            <div className="space-y-6">

                {/* Stat Cards */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
                    <StatCard icon="👥" label="Active Members" value={members.filter((m: any) => m.active).length} color="indigo" />
                    <StatCard icon="💰" label="Total Collected" value={fmt(totalCollected)} sub="all time" color="emerald" />
                    <StatCard icon="🏦" label="Loans Outstanding" value={fmt(totalLoanOut)} sub={`${activeLoans.length} active`} color="amber" />
                    <StatCard icon="⚠️" label="Pending Amount" value={fmt(pendingAmt)} sub={`${pendingCount} entries`} color="rose" />
                    {/* <StatCard
                        icon="🏧"
                        label="Available Balance"
                        value={fmt(availableBalance)}
                        sub="collected − loans"
                        color={availableBalance >= 0 ? "emerald" : "rose"}
                    /> */}
                </div>

                {/* Active Loan Members Breakdown */}
                {activeLoans.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="px-5 py-4 border-b bg-amber-50">
                            <SectionHeader
                                title="Active Loan Members — Monthly Due"
                                sub="Contribution + EMI + Interest = Total this month"
                            />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        {["Member", "Contribution", "EMI", "Interest", "Total Due", "Outstanding"].map(h => (
                                            <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeLoans.map((l: any) => {
                                        const m = members.find((x: any) => Number(x.id) === Number(l.memberId));
                                        const contrib = Number(m?.monthlyContrib) || 0;
                                        const interest = calcMonthlyInterest(l, currentMonth);
                                        const total = contrib + Number(l.emiAmount) + interest;
                                        return (
                                            <tr key={l.id} className="border-b border-gray-200 last:border-0 hover:bg-amber-50/40 transition-colors">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-7 h-7 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">{m?.name?.[0]}</div>
                                                        <span className="font-medium text-gray-800">{m?.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-emerald-600 font-medium">{fmt(contrib)}</td>
                                                <td className="px-4 py-3 text-indigo-600 font-medium">{fmt(l.emiAmount)}</td>
                                                <td className="px-4 py-3 text-rose-600 font-medium">{fmt(interest)}</td>
                                                <td className="px-4 py-3">
                                                    <span className="bg-amber-100 text-amber-900 font-bold px-3 py-1 rounded-lg text-xs">{fmt(total)}</span>
                                                </td>
                                                <td className="px-4 py-3 text-gray-500">{fmt(calcOutstanding(l))}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {totalMonthlyInterest > 0 && (
                            <div className="px-5 py-3 bg-rose-50 border-t text-xs text-rose-700">
                                Monthly interest income from active loans: <strong>{fmt(totalMonthlyInterest)}</strong>
                            </div>
                        )}
                    </div>
                )}

                {/* Fund Summary + Contribution Amounts */}
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
                        <SectionHeader title="Fund Summary" />
                        <div>
                            <InfoRow label="Total Members" value={String(members.filter((m: any) => m.active).length)} valueClass="text-indigo-600" />
                            <InfoRow label="Total Collected" value={fmt(totalCollected)} valueClass="text-emerald-600" />
                            <InfoRow label="On Loan (outstanding)" value={fmt(totalLoanOut)} valueClass="text-amber-600" />
                            <InfoRow label="Monthly Interest Due" value={fmt(totalMonthlyInterest)} valueClass="text-rose-600" />
                            <InfoRow label="Pending Collections" value={fmt(pendingAmt)} valueClass="text-red-500" />
                            <InfoRow label="Available Balance" value={fmt(totalCollected - totalLoanOut)} valueClass="text-gray-800 font-bold" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
                        <SectionHeader title="Contribution Amounts" sub="Per member monthly" />
                        <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                            {members.filter((m: any) => m.active).map((m: any) => (
                                <div key={m.id} className="flex justify-between items-center py-1.5 border-b border-gray-200 last:border-0">
                                    <div className="flex items-center gap-2">
                                        <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center text-xs">{m.name[0]}</div>
                                        <span className="text-sm text-gray-700">{m.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold text-emerald-600">{fmt(m.monthlyContrib)}</span>
                                        {m.monthlyContrib !== 1500 && <Badge text="Custom" color="indigo" />}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Recent Activity — last 5 paid contributions */}
                {contributions.filter(c => c.paid && c.paidDate).length > 0 && (
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
                        <SectionHeader title="Recent Payments" sub="Last 5 recorded payments" />
                        <div className="space-y-1 mt-2">
                            {contributions
                                .filter(c => c.paid && c.paidDate)
                                .sort((a, b) => (b.paidDate || "").localeCompare(a.paidDate || ""))
                                .slice(0, 5)
                                .map(c => {
                                    const m = members.find((x: any) => x.id === c.memberId);
                                    return (
                                        <div key={c.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">{m?.name?.[0]}</div>
                                                <div>
                                                    <span className="text-sm font-medium text-gray-800">{m?.name}</span>
                                                    <span className="text-xs text-gray-400 ml-2">{c.month}</span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-sm font-semibold text-emerald-600">{fmt(c.amount)}</div>
                                                <div className="text-xs text-gray-400">{c.paidDate}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                )}

            </div>
        </DashboardShell>
    );
}