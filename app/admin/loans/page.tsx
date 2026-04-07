"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import LoansPage from "@/app/components/LoansPage";
import { INITIAL_MEMBERS, INITIAL_LOANS, calcOutstanding, calcPaidEmis } from "@/utils/data";
import type { Loan, Contribution } from "@/utils/data";
import DashboardShell from "@/app/components/DashboardShell";

export default function LoansRoute() {
  const [members, setMembers] = useState(INITIAL_MEMBERS);

  const [loans, setLoans] = useState<Loan[]>(INITIAL_LOANS);
  const [loading, setLoading] = useState(true);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);

  // ── Load from API on mount ──────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const [membersRes, loansRes, contribRes] =  await Promise.all([
          fetch("/api/members"),  
          fetch("/api/loans"),
          fetch("/api/contributions"),
      ]);
 
        if (loansRes.ok) {
          const data = await loansRes.json();
          if (Array.isArray(data) && data.length > 0) setLoans(data);
        }
        if (membersRes.ok) {
          const data = await membersRes.json();
          if (Array.isArray(data) && data.length > 0) setMembers(data);
        }
        if (contribRes.ok) {
          const data = await contribRes.json();
          if (Array.isArray(data) && data.length > 0) setContributions(data);
        }

      } catch (err) {
        console.error("Failed to load loans:", err);
      } finally {
        setLoading(false);
        isFirstLoad.current = false;
      }
    }
    load();
  }, []);

  // ── Save to API ─────────────────────────────────────────────
  const save = useCallback(async (data: Loan[]) => {
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setSaveStatus(res.ok ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaveStatus("idle"), 2000);
  }, []);

  // ── Auto-save whenever loans change (skip first load) ───────
  const handleSetLoans: typeof setLoans = useCallback((updater) => {
    setLoans(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!isFirstLoad.current) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => save(next), 800);
      }
      return next;
    });
  }, [save]);


  const handleDelete = useCallback((id: number) => {
    handleSetLoans(prev => prev.filter(l => l.id !== id));
  }, [handleSetLoans]);

  const handleRecordEmi = useCallback((id: number) => {
    handleSetLoans(prev => prev.map(l => {
      if (l.id !== id) return l;
      const newPaid = l.paidEmis + 1;
      return {
        ...l,
        paidEmis: newPaid,
        status: calcOutstanding({ ...l, paidEmis: newPaid }) <= 0 ? "closed" : "active",
      };
    }));
  }, [handleSetLoans]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }


  return (
    <DashboardShell>
      <div className="relative">
        {/* Save status toast */}
        {saveStatus !== "idle" && (
          <div className={`fixed bottom-4 right-4 z-50 px-4 py-2 rounded-xl text-sm font-medium shadow-lg
          ${saveStatus === "saving" ? "bg-amber-100 text-amber-700 border border-amber-200" : ""}
          ${saveStatus === "saved" ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : ""}
          ${saveStatus === "error" ? "bg-red-100 text-red-700 border border-red-200" : ""}
        `}>
            {saveStatus === "saving" && "💾 Saving…"}
            {saveStatus === "saved" && "✓ Saved"}
            {saveStatus === "error" && "⚠ Save failed"}
          </div>
        )}

        <LoansPage
          members={members}
          loans={loans}
          setLoans={handleSetLoans}
          onDelete={handleDelete}
          onRecordEmi={handleRecordEmi} 
          contributions={contributions}
        />
      </div>
    </DashboardShell>
  );
}