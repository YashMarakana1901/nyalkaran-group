import { ReactNode } from 'react';
import React from 'react';

// ─── BADGE ───────────────────────────────────────────────────────────────────────
interface BadgeProps {
  text: string;
  color?: "green" | "red" | "amber" | "indigo" | "gray" | "rose";
}

export function Badge({ text, color = "gray" }: BadgeProps) {
  const colors = {
    green:  "bg-emerald-100 text-emerald-700 border border-emerald-200",
    red:    "bg-red-100 text-red-700 border border-red-200",
    amber:  "bg-amber-100 text-amber-700 border border-amber-200",
    indigo: "bg-indigo-100 text-indigo-700 border border-indigo-200",
    gray:   "bg-gray-100 text-gray-500 border border-gray-200",
    rose:   "bg-rose-100 text-rose-700 border border-rose-200",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[color]}`}>{text}</span>;
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────────
interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color?: "indigo" | "emerald" | "amber" | "rose";
}

export function StatCard({ icon, label, value, sub, color = "indigo" }: StatCardProps) {
  const bg = {
    indigo:  "from-indigo-500 to-indigo-700",
    emerald: "from-emerald-500 to-emerald-700",
    amber:   "from-amber-500 to-amber-700",
    rose:    "from-rose-500 to-rose-700",
  };
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${bg[color]} p-4 lg:p-5 text-white shadow-lg flex flex-col gap-1`}>
      <div className="flex items-center gap-2 opacity-75 text-xs font-medium">{icon} {label}</div>
      <div className="text-xl lg:text-2xl font-black leading-tight">{value}</div>
      {sub && <div className="text-xs opacity-60">{sub}</div>}
    </div>
  );
}

// ─── MODAL ────────────────────────────────────────────────────────────────────────
interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

export function Modal({ title, onClose, children, wide = false }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-3">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? "max-w-2xl" : "max-w-md"} max-h-[92vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10 rounded-t-2xl">
          <h3 className="text-base font-bold text-gray-800">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-all text-lg leading-none">&times;</button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

// ─── AVATAR ───────────────────────────────────────────────────────────────────────
interface AvatarProps {
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  bg?: string;
  text?: string;
}

export function Avatar({ name, size = "sm", bg = "bg-slate-800", text = "text-white" }: AvatarProps) {
  const sizes = { xs: "w-6 h-6 text-xs", sm: "w-7 h-7 text-xs", md: "w-8 h-8 text-sm", lg: "w-10 h-10 text-base", xl: "w-14 h-14 text-xl" };
  return (
    <div className={`rounded-full ${bg} ${text} font-bold flex items-center justify-center flex-shrink-0 ${sizes[size]}`}>
      {(name || "?")[0].toUpperCase()}
    </div>
  );
}

// ─── INPUT ────────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({ label, hint, ...props }: InputProps) {
  return (
    <div>
      {label && <label className="text-sm font-medium text-gray-700 block mb-1">{label}</label>}
      <input 
        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent" 
        {...props} 
        min={props.type === "number" ? 0 : props.min}
        onKeyDown={(e) => {
          if (props.type === "number" && (e.key === "-" || e.key === "e")) {
            e.preventDefault();
          }
          if (props.onKeyDown) props.onKeyDown(e);
        }}
      />
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

// ─── SELECT ───────────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  children: ReactNode;
}

export function Select({ label, children, ...props }: SelectProps) {
  return (
    <div>
      {label && <label className="text-sm font-medium text-gray-700 block mb-1">{label}</label>}
      <select className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white" {...props}>
        {children}
      </select>
    </div>
  );
}

// ─── BTN ───────────────────────────────────────────────────────────────────────────
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "emerald" | "danger" | "ghost";
  className?: string;
  children: ReactNode;
}

export function Btn({ variant = "primary", className = "", children, ...props }: BtnProps) {
  const v = {
    primary:   "bg-slate-900 text-white hover:bg-slate-700",
    secondary: "border border-gray-200 text-gray-600 hover:bg-gray-50",
    emerald:   "bg-emerald-600 text-white hover:bg-emerald-700",
    danger:    "bg-red-50 text-red-600 hover:bg-red-100",
    ghost:     "bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white",
  };
  return (
    <button className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${v[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

// ─── SECTION HEADER ────────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  sub?: string;
  action?: ReactNode;
}

export function SectionHeader({ title, sub, action }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-bold text-gray-800">{title}</h3>
        {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  sub?: string;
}

export function EmptyState({ icon, title, sub }: EmptyStateProps) {
  return (
    <div className="text-center py-14">
      <div className="text-5xl mb-3">{icon}</div>
      <div className="font-semibold text-gray-700">{title}</div>
      {sub && <div className="text-sm text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}

// ─── PROGRESS BAR ─────────────────────────────────────────────────────────────────
interface ProgressBarProps {
  pct: number;
  label?: string;
  sub?: string;
}

export function ProgressBar({ pct, label, sub }: ProgressBarProps) {
  return (
    <div>
      {(label || sub) && (
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{label}</span><span>{sub}</span>
        </div>
      )}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
    </div>
  );
}

// ─── INFO ROW ─────────────────────────────────────────────────────────────────────
interface InfoRowProps {
  label: string;
  value: string | number | ReactNode;
  valueClass?: string;
}

export function InfoRow({ label, value, valueClass = "" }: InfoRowProps) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b last:border-0 border-gray-200">
      <span className="text-sm text-gray-500">{label}</span>
      <span className={`text-sm font-medium ${valueClass}`}>{value}</span>
    </div>
  );
}
