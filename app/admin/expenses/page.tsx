"use client";

import { useState, useEffect } from "react";
import DashboardShell from "@/app/components/DashboardShell";
import ExpensesPage from "@/app/components/ExpensesPage";

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [members, setMembers] = useState<{ id: number; name: string }[]>([]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [expRes, memRes] = await Promise.all([
          fetch("/api/expenses"),
          fetch("/api/members"), // your existing members API
        ]);
        if (expRes.ok) setExpenses(await expRes.json());
        if (memRes.ok) setMembers(await memRes.json());
      } catch (err) {
        console.error("Failed to load:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expenses),
      });
      if (res.ok) {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } else {
        setSaveStatus("error");
      }
    } catch {
      setSaveStatus("error");
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <ExpensesPage
        expenses={expenses}
        setExpenses={setExpenses}
        members={members}
        onSave={handleSave}
        saveStatus={saveStatus}
      />
    </DashboardShell>
  );
}