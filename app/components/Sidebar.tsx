"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { useRouter } from "next/navigation";

const ADMIN_NAV = [
  { href: "/admin/dashboard",      icon: "📊", label: "Dashboard" },
  { href: "/admin/contributions",  icon: "💰", label: "Contributions" },
  { href: "/admin/loans",          icon: "🏦", label: "Loans" },
  { href: "/admin/payments",       icon: "💳", label: "Monthly Payments" },
  { href: "/admin/reports",        icon: "📈", label: "Reports" },
  { href: "/admin/members",        icon: "👥", label: "Members" },
];

const USER_NAV = [
  { href: "/user/dashboard",  icon: "🏠", label: "My Dashboard" },
  { href: "/user/mycontrib",  icon: "💰", label: "My Payments" },
  { href: "/user/myloan",     icon: "🏦", label: "My Loan" },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

//   const navItems = user?.role === "admin" ? ADMIN_NAV : USER_NAV;

  const handleLogout = () => {
    logout();
    router.push("/auth/login");
  };

  return (
    <>
      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col
          w-60 bg-gradient-to-b from-slate-900 to-slate-800 text-white
          transform transition-transform duration-300 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0 lg:static lg:flex-shrink-0
        `}
      >
        {/* Logo */}
        <div className="p-4 border-b border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 flex items-center justify-center text-slate-900 font-black text-lg shadow">
              ₹
            </div>
            <div>
              <div className="font-black text-sm leading-tight">ChitFund Pro</div>
              <div className="text-slate-500 text-xs">Savings Group</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {ADMIN_NAV.map((n) => {
            const isActive = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={onClose}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left
                  ${isActive
                    ? "bg-amber-400 text-slate-900 font-bold shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/10"}
                `}
              >
                <span className="text-base">{n.icon}</span>
                <span>{n.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User info + sign out */}
        <div className="p-3 border-t border-slate-700/60 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 font-black flex items-center justify-center text-sm flex-shrink-0">
              {user?.name?.[0]}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-tight truncate">{user?.name}</div>
              <div className="text-slate-500 text-xs capitalize">{user?.role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg py-2 transition-all font-medium"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Overlay (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}
    </>
  );
}