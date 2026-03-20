"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { INITIAL_MEMBERS, INITIAL_LOANS, genContributions } from "@/utils/data";
import type { Loan } from "@/utils/data";
import MonthlyPaymentsPage from "@/app/components/MonthlyPaymentsPage";
import DashboardShell from "@/app/components/DashboardShell";

export default function PaymentsRoute() {
    const [members, setMembers] = useState(INITIAL_MEMBERS);

    const [contributions, setContributions] = useState(() => genContributions(INITIAL_MEMBERS));
    const [loans, setLoans] = useState<Loan[]>(INITIAL_LOANS);
    const [loading, setLoading] = useState(true);
    const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isFirstLoad = useRef(true);

    // ── Load all data on mount ──────────────────────────────────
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
                console.error("Failed to load payments data:", err);
            } finally {
                setLoading(false);
                isFirstLoad.current = false;
            }
        }
        load();
    }, []);

    // ── Generic save helper ─────────────────────────────────────
    const save = useCallback(async (endpoint: string, data: any) => {
        setSaveStatus("saving");
        try {
            const res = await fetch(endpoint, {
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

    // ── Auto-save contributions on change ───────────────────────
    const handleSetContributions: typeof setContributions = useCallback((updater) => {
        setContributions(prev => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (!isFirstLoad.current) {
                if (saveTimer.current) clearTimeout(saveTimer.current);
                saveTimer.current = setTimeout(() => save("/api/contributions", next), 800);
            }
            return next;
        });
    }, [save]);

    // ── Auto-save loans on change ───────────────────────────────
    const handleSetLoans: typeof setLoans = useCallback((updater) => {
        setLoans(prev => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (!isFirstLoad.current) {
                if (saveTimer.current) clearTimeout(saveTimer.current);
                saveTimer.current = setTimeout(() => save("/api/loans", next), 800);
            }
            return next;
        });
    }, [save]);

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

                <MonthlyPaymentsPage
                    members={members}
                    contributions={contributions}
                    setContributions={handleSetContributions}
                    loans={loans}
                    setLoans={handleSetLoans}
                />
            </div>
        </DashboardShell>
    );
}