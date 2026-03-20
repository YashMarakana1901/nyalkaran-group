import { ReactNode } from "react";

// ─── TYPES ───────────────────────────────────────────────────────────────────────
export interface Member {
    id: number;
    name: string;
    phone: string;
    joinDate: string;
    active: boolean;
    monthlyContrib: number;
  }
  
  export interface ContributionRule {
    start: string; // Format: "YYYY-MM"
    end: string;   // Format: "YYYY-MM"
    amount: number;
  }
  
  export interface Contribution {
    id: number;
    memberId: number;
    name: ReactNode;
    month: string; // Format: "YYYY-MM"
    amount: number;
    paid: boolean;
    paidDate: string | null; // Format: "YYYY-MM-DD" or null
  }
  
  export interface Loan {
    status: string;
    id: number;
    memberId: number;
    amount: number;
    date: string; // Format: "YYYY-MM-DD"
    emiAmount: number;
    emiStart: string; // Format: "YYYY-MM"
    emiEnd: string; // Format: "YYYY-MM"
    interestRate: number;
    paidEmis: number;
  }
  
  export interface Credential {
    username: string;
    password: string;
    role: "admin" | "user";
    name: string;
    memberId?: number;
  }
  
  export interface Credentials {
    [key: string]: Credential;
  }
  
  // ─── MEMBERS ────────────────────────────────────────────────────────────────────
  export const INITIAL_MEMBERS: Member[] = [
    { id: 1,  name: "Mayurbhai",   phone: "9876543201", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 2,  name: "Pujan",       phone: "9876543202", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 3,  name: "Yash",        phone: "9876543203", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 4,  name: "Chetan",      phone: "9876543204", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 5,  name: "Jenish",      phone: "9876543205", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 6,  name: "Nirav",       phone: "9876543206", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 7,  name: "Nikhil",      phone: "9876543207", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 8,  name: "Parag",       phone: "9876543208", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 9,  name: "Kaushal",     phone: "9876543209", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 10, name: "Pankajbhai",  phone: "9876543210", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 11, name: "Yogeshbhai",  phone: "9876543211", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 12, name: "Atulbhai",    phone: "9876543212", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 13, name: "Priteshbhai", phone: "9876543213", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 14, name: "Sahil",       phone: "9876543214", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 15, name: "Vajubhai",    phone: "9876543215", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 16, name: "Krupal",      phone: "9876543216", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 17, name: "Brijesh",     phone: "9876543217", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 18, name: "Harikrushn",  phone: "9876543218", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 19, name: "Dhavalbhai",  phone: "9876543219", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 20, name: "Raxit",       phone: "9876543220", joinDate: "2024-03-01", active: true, monthlyContrib: 1500 },
    { id: 21, name: "Hari",        phone: "9876543221", joinDate: "2024-03-02", active: true, monthlyContrib: 1500 },
  ];
  
  export const CONTRIBUTION_RULES: ContributionRule[] = [
    {
      start: "2024-03",
      end: "2025-04",
      amount: 1000,
    },
    {
      start: "2025-05",
      end: "2026-02",
      amount: 1500,
    },
  ];
  
  export const genContributions = (members: Member[]): Contribution[] => {
    const months: string[] = [
      "2024-03", "2024-04", "2024-05", "2024-06", "2024-07", "2024-08",
      "2024-09", "2024-10", "2024-11", "2024-12",
      "2025-01", "2025-02", "2025-03", "2025-04", "2025-05", "2025-06",
      "2025-07", "2025-08", "2025-09", "2025-10", "2025-11", "2025-12",
      "2026-01", "2026-02"
    ];
  
    const contributions: Contribution[] = [];
    let id = 1;
  
    members.forEach((member) => {
      months.forEach((month) => {
        const rule = CONTRIBUTION_RULES.find((r) => month >= r.start && month <= r.end);
        const amount = rule ? rule.amount : 0;
  
        contributions.push({
          id: id++,
          memberId: member.id,
          month,
          amount,
          paid: false,
          paidDate: null,
        });
      });
    });
  
    return contributions;
  };
  
  export const INITIAL_LOANS: Loan[] = [];
  
  export const CREDENTIALS: Credentials = {
    admin: { username: "admin", password: "admin123", role: "admin", name: "Admin" },
    // user3: { username: "yash",  password: "yash123",  role: "user",  name: "Yash",      memberId: 3 },
    // user7: { username: "nikhil",password: "nikhil123",role: "user",  name: "Nikhil",    memberId: 7 },
    // user1: { username: "ravi",  password: "ravi123",  role: "user",  name: "Mayurbhai", memberId: 1 },
  };
  
  // ─── HELPERS ────────────────────────────────────────────────────────────────────
  export const fmt = (n: number | null): string => n ? "₹" + Number(n).toLocaleString("en-IN") : "₹0";
  
  export const monthName = (m: string): string => {
    if (!m) return "";
    const [year, month] = m.split("-");
    return new Date(Number(year), Number(month) - 1).toLocaleString("en-US", { month: "short", year: "numeric" });
  };
  
  export const today = (): string => new Date().toISOString().split("T")[0];
  
  // In utils/data.ts — add totalPaidAmount field support
  export const calcOutstanding = (loan: any): number => {
    // If totalPaidAmount is tracked, use direct subtraction
    if (loan.totalPaidAmount !== undefined) {
      return Math.max(0, loan.amount - loan.totalPaidAmount);
    }
    // Otherwise use paidEmis count
    let balance = loan.amount;
    for (let i = 0; i < loan.paidEmis; i++) {
      const interest = Math.round(balance * (loan.interestRate / 100));
      balance = Math.round(balance + interest - loan.emiAmount);
    }
    return Math.max(0, balance);
  };


  export const calcMonthlyInterest = (loan: any): number => {
    const balance = calcOutstanding(loan);
    return Math.round(balance * (loan.interestRate / 100));
  };
  