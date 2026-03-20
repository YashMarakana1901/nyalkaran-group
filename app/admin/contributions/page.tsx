"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import ContributionsPage from "@/app/components/ContributionsPage";
import { INITIAL_MEMBERS, genContributions, calcOutstanding } from "@/utils/data";
import DashboardShell from "@/app/components/DashboardShell";

export default function ContributionsRoute() {
  const [members, setMembers] = useState(INITIAL_MEMBERS);

  const [contributions, setContributions] = useState(() => genContributions(INITIAL_MEMBERS));
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);
  const [loans, setLoans] = useState<any[]>([]);  // start empty, load from API


  // Load from API on mount
  // Replace the static load useEffect with this:

  const loadData = useCallback(async () => {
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
        if (Array.isArray(data)) setLoans(data);
      }
    } catch (err) {
      console.error("Failed to load:", err);
    }
  }, []);

  useEffect(() => {
    async function init() {
      await loadData();
      setLoading(false);
      isFirstLoad.current = false;
    }
    init();
  }, [loadData]);
  
  // ── Refetch when tab becomes visible (user switches back from Loans page) ──
  useEffect(() => {
    const onFocus = () => {
      if (!isFirstLoad.current) loadData();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadData]);

  // 3. Fix the prefill useEffect — also clear EMI/interest when loan is deleted
  useEffect(() => {
    if (isFirstLoad.current) return;

    setContributions(prev => prev.map(c => {
      const loan = loans.find((l: any) => l.memberId === c.memberId && l.status === "active");

      // ── Loan was deleted/closed — clear EMI & interest ──
      if (!loan) {
        if (!c.emi && !c.interest) return c; // already clear
        return { ...c, emi: 0, interest: 0 };
      }

      // ── Loan exists — prefill if 0 or undefined ──
      const needsEmi = !c.emi || c.emi === 0;
      const needsInterest = !c.interest || c.interest === 0;
      if (!needsEmi && !needsInterest) return c;

      return {
        ...c,
        emi: needsEmi ? loan.emiAmount : c.emi,
        interest: needsInterest ? Math.round(
          calcOutstanding(loan) * (loan.interestRate / 100)
        ) : c.interest,
      };
    }));
  }, [loans]); // ← runs every time loans changes, including after delete

  // Save function
  // Add loans save to the existing save function — replace save():
  const save = useCallback(async (contribData: typeof contributions, loansData?: typeof loans) => {
    setSaveStatus("saving");
    try {
      const saves = [
        fetch("/api/contributions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(contribData),
        })
      ];
      if (loansData) {
        saves.push(fetch("/api/loans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(loansData),
        }));
      }
      const results = await Promise.all(saves);
      setSaveStatus(results.every(r => r.ok) ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaveStatus("idle"), 2000);
  }, []);

  // Add loans setter that also saves:
  const handleSetLoans = useCallback((updater: any) => {
    setLoans((prev: any) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!isFirstLoad.current) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => save(contributions, next), 800);
      }
      return next;
    });
  }, [save, contributions]);

  // Manual save button handler — saves current state
  const handleSave = useCallback(() => {
    save(contributions);
  }, [save, contributions]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <DashboardShell>
      <ContributionsPage
        members={members}
        contributions={contributions}
        setContributions={setContributions}
        loans={loans}
        setLoans={handleSetLoans}   // ← add
        onSave={handleSave}
        saveStatus={saveStatus}
      />
    </DashboardShell>
  );
}