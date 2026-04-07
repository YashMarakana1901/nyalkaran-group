"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import CollectionPortal from "@/app/components/CollectionPortal";
import { INITIAL_MEMBERS, genContributions, calcOutstanding, calcMonthlyInterest } from "@/utils/data";
import DashboardShell from "@/app/components/DashboardShell";

export default function ContributionsRoute() {
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [contributions, setContributions] = useState(() => genContributions(INITIAL_MEMBERS));
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);
  const [loans, setLoans] = useState<any[]>([]);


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
    const onFocus = () => { if (!isFirstLoad.current) loadData(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadData]);

  // 3. Fix the prefill useEffect — also clear EMI/interest when loan is deleted
  // In ContributionsRoute, the loans prefill useEffect needs a guard:
  useEffect(() => {
    if (isFirstLoad.current) return;
    // Add an extra guard: only run if loans actually have data
    if (loans.length === 0) return;   // ← add this line
    
    setContributions((prev: any[]) => prev.map((c: any) => {
      const loan = loans.find((l: any) => 
        l.memberId === c.memberId && 
        l.status === "active" &&
        c.month >= (l.startDate || l.date || "").slice(0, 7)
      );
      if (!loan) {
        if (!c.emi && !c.interest) return c;
        return { ...c, emi: 0, interest: 0 };
      }
      const needsEmi = !c.emi || c.emi === 0;
      const needsInterest = !c.interest || c.interest === 0;
      if (!needsEmi && !needsInterest) return c;
      return {
        ...c,
        emi: needsEmi ? loan.emiAmount : c.emi,
        interest: needsInterest ? calcMonthlyInterest(loan, c.month) : c.interest,
      };
    }));
  }, [loans]);

  
  // Add loans save to the existing save function — replace save():
    const save = useCallback(async (contribData: typeof contributions, loansData?: typeof loans) => {
    setSaveStatus("saving");
    try {
      const saves: Promise<Response>[] = [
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

  const contributionsRef = useRef(contributions);
  contributionsRef.current = contributions;

  useEffect(() => {
    if (isFirstLoad.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      save(contributionsRef.current);
    }, 800);
  }, [contributions, save]);


  // Add loans setter that also saves:
   const handleSetLoans = useCallback((updater: any) => {
    setLoans((prev: any) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!isFirstLoad.current) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => save(contributionsRef.current, next), 800);
      }
      return next;
    });
  }, [save]);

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
      <CollectionPortal
        members={members}
        contributions={contributions}
        setContributions={setContributions}
        loans={loans}
        setLoans={handleSetLoans}
        onSave={handleSave}
        saveStatus={saveStatus}
      />
    </DashboardShell>
  );
}