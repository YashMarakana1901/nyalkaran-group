"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/app/components/Sidebar";

const ALL_NAV = [
  { href: "/admin/dashboard",     icon: "📊", label: "Dashboard" },
  { href: "/admin/members",       icon: "👥", label: "Members" },
  { href: "/admin/collection",     icon: "💰", label: "Collection Portal" },
  { href: "/admin/loans",         icon: "🏦", label: "Loans" },
  { href: "/admin/reports",       icon: "📈", label: "Reports" },
  { href: "/admin/expenses",      icon: "💸", label: "Expenses" },
  { href: "/admin/members",        icon: "👥", label: "Members" },
//   { href: "/user/dashboard",      icon: "🏠", label: "My Dashboard" },
//   { href: "/user/mycontrib",      icon: "💰", label: "My Payments" },
//   { href: "/user/myloan",         icon: "🏦", label: "My Loan" },
];

// Routes where sidebar + header should NOT appear
const AUTH_ROUTES = ["/auth/login", "/auth/register", "/auth/forgot-password"];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  const isAuthPage = AUTH_ROUTES.some(route => pathname.startsWith(route));

  // ── Auth pages: render children only, no shell ──
  if (isAuthPage) {
    return <>{children}</>;
  }

  const currentNav = ALL_NAV.find(
    (n) => pathname === n.href || pathname.startsWith(n.href + "/")
  );

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "#f1f5f9",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      }}
    >
      {/* Sidebar */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Right side */}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, overflow: "hidden" }}>

        {/* Sticky header */}
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 20,
            background: "white",
            borderBottom: "1px solid #e5e7eb",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}
        >
          {/* Hamburger — mobile only */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden"
            style={{
              padding: "6px",
              borderRadius: "8px",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "#6b7280",
              display: "flex",
              alignItems: "center",
            }}
          >
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: "18px" }}>{currentNav?.icon}</span>
            <h1 style={{
              fontWeight: 700,
              color: "#1f2937",
              fontSize: "15px",
              margin: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {currentNav?.label}
            </h1>
          </div>

          <span style={{ fontSize: "12px", color: "#9ca3af", whiteSpace: "nowrap" }}>
            {new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}
          </span>
        </header>

        {/* Page content */}
        <main className="max-h-[calc(100vh-57px)] overflow-y-auto" style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
          {children}
        </main>
      </div>
    </div>
  );
}