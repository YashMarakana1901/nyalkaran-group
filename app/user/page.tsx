import React from 'react';
import { Badge, ProgressBar, InfoRow, SectionHeader } from '@/app/components/UI';
import { fmt, monthName, calcOutstanding, calcMonthlyInterest, today } from "@/utils/data";

// ─── TYPES ─────────────────────────────────────────────────────────────────────
type User = {
  memberId: number;
  [key: string]: any;
};

type Member = {
  id: number;
  name: string;
  joinDate: string;
  monthlyContrib: number;
  [key: string]: any;
};

type Contribution = {
  id: string | number;
  memberId: number;
  month: string;
  amount: number;
  paid: boolean;
  paidDate?: string;
};

type Loan = {
  id: number;
  memberId: number;
  amount: number;
  date: string;
  status: "active" | "closed";
  interestRate: number;
  emiAmount: number;
  paidEmis: number;
  [key: string]: any;
};

// ─── USER DASHBOARD ───────────────────────────────────────────────────────────
type UserDashboardProps = {
  user: User;
  members: Member[];
  contributions: Contribution[];
  loans: Loan[];
};

export function UserDashboard({ user, members, contributions, loans }: UserDashboardProps) {
  const me = members.find(m => m.id === user.memberId);
  const myContribs = contributions.filter(c => c.memberId === user.memberId);
  const myLoan = loans.find(l => l.memberId === user.memberId && l.status === "active");
  const totalPaid = myContribs.filter(c => c.paid).reduce((a, c) => a + c.amount, 0);
  const pendingCount = myContribs.filter(c => !c.paid).length;
  const monthlyInterest = myLoan ? calcMonthlyInterest(myLoan, today().slice(0, 7)) : 0;
  const totalMonthlyDue = (me?.monthlyContrib || 0) + (myLoan ? myLoan.emiAmount + monthlyInterest : 0);

  return (
    <div className="space-y-5 max-w-xl mx-auto lg:max-w-none">
      {/* ... rest of your JSX remains unchanged ... */}
    </div>
  );
}

// ─── MY CONTRIBUTIONS ─────────────────────────────────────────────────────────
type MyContributionsProps = {
  user: User;
  contributions: Contribution[];
};

export function MyContributions({ user, contributions }: MyContributionsProps) {
  const myC = contributions.filter(c => c.memberId === user.memberId).sort((a, b) => b.month.localeCompare(a.month));
  const paid = myC.filter(c => c.paid).reduce((a, c) => a + c.amount, 0);
  const due = myC.filter(c => !c.paid).reduce((a, c) => a + c.amount, 0);

  return (
    <div className="space-y-4 max-w-xl mx-auto lg:max-w-none">
      {/* ... rest of your JSX remains unchanged ... */}
    </div>
  );
}

// ─── MY LOAN ───────────────────────────────────────────────────────────────────
type MyLoanProps = {
  user: User;
  members: Member[];
  loans: Loan[];
};

export function MyLoan({ user, members, loans }: MyLoanProps) {
  const me = members.find(m => m.id === user.memberId);
  const myLoans = loans.filter(l => l.memberId === user.memberId);

  if (!myLoans.length) return (
    <div className="text-center py-16 max-w-sm mx-auto">
      {/* ... rest of your JSX remains unchanged ... */}
    </div>
  );

  return (
    <div className="space-y-4 max-w-xl mx-auto lg:max-w-none">
      {/* ... rest of your JSX remains unchanged ... */}
    </div>
  );
}
