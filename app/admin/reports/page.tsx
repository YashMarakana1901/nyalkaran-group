"use client";

import { useState, useEffect, useCallback } from "react";
import { INITIAL_MEMBERS, INITIAL_LOANS, genContributions } from "@/utils/data";
import ReportsPage from "@/app/components/ReportsPage";
import DashboardShell from "@/app/components/DashboardShell";

export default function ReportsRoute() {
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [contributions, setContributions] = useState(() => genContributions(INITIAL_MEMBERS));
  const [loans, setLoans] = useState(INITIAL_LOANS);
  const [loading, setLoading] = useState(true);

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
        if (Array.isArray(data) && data.length > 0) setLoans(data);
      }
    } catch (err) {
      console.error("Failed to load reports data:", err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  // Refetch when tab gets focus
  useEffect(() => {
    const onFocus = () => loadData();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <DashboardShell>
      <ReportsPage
        members={members}
        contributions={contributions}
        loans={loans}
      />
    </DashboardShell>
  );
}