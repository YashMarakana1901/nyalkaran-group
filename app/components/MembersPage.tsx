"use client";
import React, { useState, ChangeEvent, useMemo } from "react";
import { Badge, Modal, Avatar, Btn, Input, SectionHeader } from '@/app/components/UI';
import { fmt, calcOutstanding, today } from '@/utils/data';

type Member = {
  id: number;
  name: string;
  phone: string;
  joinDate: string;
  monthlyContrib: number;
  active: boolean;
  // Exit fields
  leftDate?: string;
  leftReason?: string;
  refundAmount?: number;
  refundPaid?: boolean;
  refundDate?: string;
};

type Contribution = {
  memberId: number;
  amount: number;
  paid: boolean;
  month?: string;
};

type Loan = {
  memberId: number;
  status: "active" | "closed";
  [key: string]: any;
};

type FormState = {
  name: string;
  phone: string;
  joinDate: string;
  monthlyContrib: number | string;
};

type EditFormState = Partial<Member> & { monthlyContrib?: number | string };

type ExitFormState = {
  leftDate: string;
  leftReason: string;
  refundAmount: number | string;
  refundPaid: boolean;
  refundDate: string;
};

type MembersPageProps = {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  contributions: Contribution[];
  loans: Loan[];
};

const BLANK: FormState = { name: "", phone: "", joinDate: today(), monthlyContrib: 1500 };
const BLANK_EXIT: ExitFormState = { leftDate: today(), leftReason: "", refundAmount: 0, refundPaid: false, refundDate: "" };

const LEFT_REASONS = ["Personal Reasons", "Financial Difficulty", "Relocated", "Dissatisfied", "Job Change", "Other"];

function StatCard({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
      <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-black ${color || "text-slate-800"}`}>{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function MembersPage({ members, setMembers, contributions, loans }: MembersPageProps) {
  const [tab, setTab] = useState<"active" | "left">("active");
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [exitId, setExitId] = useState<number | null>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  const [refundId, setRefundId] = useState<number | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [editForm, setEditForm] = useState<EditFormState>({});
  const [exitForm, setExitForm] = useState<ExitFormState>(BLANK_EXIT);
  const [search, setSearch] = useState("");

  const f = (k: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));
  const ef = (k: keyof EditFormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setEditForm((p) => ({ ...p, [k]: e.target.value }));

  const getMemberPaid = (memberId: number) =>
    contributions.filter(c => c.memberId === memberId && c.paid).reduce((a, c) => a + Number(c.amount), 0);

  const getMemberContribHistory = (memberId: number) =>
    contributions.filter(c => c.memberId === memberId).sort((a, b) => (b.month || "").localeCompare(a.month || ""));

  const activeMembers = members.filter(m => m.active);
  const leftMembers = members.filter(m => !m.active);
  const filtered = (tab === "active" ? activeMembers : leftMembers)
    .filter(m => m.name.toLowerCase().includes(search.toLowerCase()));

  // Stats
  const totalActivePaid = useMemo(() =>
    activeMembers.reduce((acc, m) => acc + getMemberPaid(m.id), 0), [members, contributions]);
  const pendingRefunds = leftMembers.filter(m => m.refundAmount && !m.refundPaid).length;
  const totalRefundDue = leftMembers.filter(m => m.refundAmount && !m.refundPaid)
    .reduce((acc, m) => acc + Number(m.refundAmount || 0), 0);

  const addMember = () => {
    if (!form.name.trim()) return;
    setMembers(p => [...p, { ...form, id: Date.now(), active: true, monthlyContrib: Number(form.monthlyContrib) || 1500 }]);
    setForm(BLANK);
    setAddOpen(false);
  };

  const openEdit = (m: Member) => { setEditForm({ ...m }); setEditId(m.id); };

  const saveEdit = () => {
    setMembers(p => p.map(m => m.id === editId
      ? { ...m, ...editForm, monthlyContrib: Number(editForm.monthlyContrib) || 1500 }
      : m
    ));
    setEditId(null);
  };

  const openExit = (m: Member) => {
    const totalPaid = getMemberPaid(m.id);
    setExitForm({ ...BLANK_EXIT, refundAmount: totalPaid });
    setExitId(m.id);
  };

  const saveExit = () => {
    setMembers(p => p.map(m => m.id === exitId
      ? {
          ...m,
          active: false,
          leftDate: exitForm.leftDate,
          leftReason: exitForm.leftReason,
          refundAmount: Number(exitForm.refundAmount) || 0,
          refundPaid: exitForm.refundPaid,
          refundDate: exitForm.refundPaid ? exitForm.refundDate : undefined,
        }
      : m
    ));
    setExitId(null);
    setExitForm(BLANK_EXIT);
  };

  const markRefundPaid = (id: number, date: string) => {
    setMembers(p => p.map(m => m.id === id ? { ...m, refundPaid: true, refundDate: date } : m));
    setRefundId(null);
  };

  const reactivate = (id: number) => {
    setMembers(p => p.map(m => m.id === id
      ? { ...m, active: true, leftDate: undefined, leftReason: undefined }
      : m
    ));
  };

  const handleDelete = () => {
    if (deleteConfirmId !== null) {
      setMembers(p => p.filter(m => m.id !== deleteConfirmId));
      setDeleteConfirmId(null);
    }
  };

  const viewMember = members.find(m => m.id === viewId);
  const exitMember = members.find(m => m.id === exitId);
  const refundMember = members.find(m => m.id === refundId);

  return (
    <div className="space-y-5">

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Active Members" value={String(activeMembers.length)} color="text-emerald-600" />
        <StatCard label="Left Group" value={String(leftMembers.length)} color="text-red-500" />
        <StatCard label="Total Collected" value={fmt(totalActivePaid)} color="text-indigo-600" />
        <StatCard
          label="Pending Refunds"
          value={String(pendingRefunds)}
          color={pendingRefunds > 0 ? "text-amber-600" : "text-gray-400"}
          sub={pendingRefunds > 0 ? fmt(totalRefundDue) + " due" : "All clear"}
        />
      </div>

      {/* Tabs + Search + Add */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button
              onClick={() => setTab("active")}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${tab === "active" ? "bg-white text-slate-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
            >
              ✅ Active <span className="ml-1 text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">{activeMembers.length}</span>
            </button>
            <button
              onClick={() => setTab("left")}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${tab === "left" ? "bg-white text-slate-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
            >
              🚪 Left Group <span className="ml-1 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">{leftMembers.length}</span>
            </button>
          </div>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search members…"
            className="border border-gray-200 rounded-xl px-4 py-2 text-sm w-full sm:w-52 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        {tab === "active" && (
          <Btn onClick={() => setAddOpen(true)} className="whitespace-nowrap">+ Add Member</Btn>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {tab === "active"
                  ? ["#", "Name", "Phone", "Joined", "Monthly", "Total Paid", "Loan", "Actions"].map(h => (
                      <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))
                  : ["#", "Name", "Left On", "Reason", "Total Paid", "Refund Amt", "Refund Status", "Actions"].map(h => (
                      <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))
                }
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 text-sm">
                    {tab === "active" ? "No active members found." : "No members have left the group."}
                  </td>
                </tr>
              ) : filtered.map((m, i) => {
                const paid = getMemberPaid(m.id);
                const loan = loans.find(l => l.memberId === m.id && l.status === "active");

                if (tab === "active") {
                  return (
                    <tr key={m.id} className="border-b border-gray-100 last:border-0 hover:bg-amber-50/30 transition-colors">
                      <td className="px-3 py-3 text-gray-400 text-xs">{i + 1}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={m.name} />
                          <span className="font-semibold text-gray-800">{m.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-gray-500 text-xs">{m.phone || "—"}</td>
                      <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">{m.joinDate}</td>
                      <td className="px-3 py-3">
                        <span className={`font-semibold text-sm ${m.monthlyContrib !== 1500 ? "text-indigo-600" : "text-emerald-600"}`}>
                          {fmt(m.monthlyContrib)}
                        </span>
                        {m.monthlyContrib !== 1500 && <span className="ml-1 text-xs text-indigo-400">custom</span>}
                      </td>
                      <td className="px-3 py-3 text-emerald-600 font-semibold">{paid > 0 ? fmt(paid) : <span className="text-gray-300">—</span>}</td>
                      <td className="px-3 py-3">
                        {loan
                          ? <div><Badge text="Has Loan" color="amber" /><div className="text-xs text-gray-400 mt-0.5">{fmt(calcOutstanding(loan))} left</div></div>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          <button onClick={() => setViewId(m.id)} className="text-xs px-2.5 py-1 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 font-medium transition-all border border-gray-200">👁 View</button>
                          <button onClick={() => openEdit(m)} className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-all">✏️ Edit</button>
                          <button onClick={() => openExit(m)} className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium transition-all">🚪 Exit</button>
                        </div>
                      </td>
                    </tr>
                  );
                } else {
                  // Left members tab
                  return (
                    <tr key={m.id} className="border-b border-gray-100 last:border-0 hover:bg-red-50/20 transition-colors">
                      <td className="px-3 py-3 text-gray-400 text-xs">{i + 1}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={m.name} />
                          <div>
                            <div className="font-semibold text-gray-700">{m.name}</div>
                            <div className="text-xs text-gray-400">{m.phone || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">{m.leftDate || "—"}</td>
                      <td className="px-3 py-3">
                        {m.leftReason
                          ? <Badge text={m.leftReason} color="gray" />
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-3 py-3 text-indigo-600 font-semibold">{fmt(paid)}</td>
                      <td className="px-3 py-3 font-bold text-rose-600">{m.refundAmount ? fmt(m.refundAmount) : <span className="text-gray-300">—</span>}</td>
                      <td className="px-3 py-3">
                        {m.refundAmount ? (
                          m.refundPaid
                            ? <div><Badge text="Refund Paid" color="green" /><div className="text-xs text-gray-400 mt-0.5">{m.refundDate}</div></div>
                            : <Badge text="Refund Pending" color="amber" />
                        ) : <span className="text-gray-300 text-xs">No Refund</span>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          <button onClick={() => setViewId(m.id)} className="text-xs px-2.5 py-1 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 font-medium border border-gray-200">👁 View</button>
                          {m.refundAmount && !m.refundPaid && (
                            <button onClick={() => setRefundId(m.id)} className="text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium">💰 Mark Paid</button>
                          )}
                          <button onClick={() => reactivate(m.id)} className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium">↩ Rejoin</button>
                          <button onClick={() => setDeleteConfirmId(m.id)} className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                }
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── ADD MEMBER MODAL ── */}
      {addOpen && (
        <Modal title="Add New Member" onClose={() => { setAddOpen(false); setForm(BLANK); }}>
          <div className="space-y-3">
            <Input label="Full Name *" value={form.name} onChange={f("name")} placeholder="Member name" />
            <Input label="Phone Number" type="text" value={form.phone} onChange={f("phone")} placeholder="10-digit number" />
            <Input label="Join Date" type="date" value={form.joinDate} onChange={f("joinDate")} />
            <Input label="Monthly Contribution (₹)" type="number" value={form.monthlyContrib} onChange={f("monthlyContrib")} hint="Default ₹1,500 — set custom amount if different" />
            <div className="flex gap-3 pt-2">
              <Btn onClick={addMember} className="flex-1 py-2.5">Add Member</Btn>
              <Btn variant="secondary" onClick={() => { setAddOpen(false); setForm(BLANK); }} className="flex-1 py-2.5">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* ── EDIT MEMBER MODAL ── */}
      {editId && (
        <Modal title={`Edit — ${editForm.name}`} onClose={() => setEditId(null)}>
          <div className="space-y-3">
            <Input label="Full Name" value={editForm.name || ""} onChange={ef("name")} />
            <Input label="Phone Number" value={editForm.phone || ""} onChange={ef("phone")} />
            <Input label="Join Date" type="date" value={editForm.joinDate || ""} onChange={ef("joinDate")} />
            <Input label="Monthly Contribution (₹)" type="number" value={editForm.monthlyContrib || 1500} onChange={ef("monthlyContrib")} />
            <div className="flex gap-3 pt-2">
              <Btn onClick={saveEdit} className="flex-1 py-2.5">Save Changes</Btn>
              <Btn variant="secondary" onClick={() => setEditId(null)} className="flex-1 py-2.5">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* ── EXIT MEMBER MODAL ── */}
      {exitId && exitMember && (
        <Modal title={`Exit Member — ${exitMember.name}`} onClose={() => { setExitId(null); setExitForm(BLANK_EXIT); }}>
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
              ⚠️ This will move <strong>{exitMember.name}</strong> to the "Left Group" tab. You can reactivate them later.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Left Date</label>
                <input type="date" value={exitForm.leftDate}
                  onChange={e => setExitForm(p => ({ ...p, leftDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Reason</label>
                <select value={exitForm.leftReason}
                  onChange={e => setExitForm(p => ({ ...p, leftReason: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                  <option value="">— Select Reason —</option>
                  {LEFT_REASONS.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Total Contributions</div>
              <div className="text-2xl font-black text-indigo-600">{fmt(getMemberPaid(exitMember.id))}</div>
              <div className="text-xs text-gray-400 mt-1">Across {getMemberContribHistory(exitMember.id).filter(c => c.paid).length} paid months</div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Refund Amount (₹)</label>
              <input type="number" value={exitForm.refundAmount}
                onChange={e => setExitForm(p => ({ ...p, refundAmount: Number(e.target.value) }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              <p className="text-xs text-gray-400 mt-1">Pre-filled with total paid. Adjust to agreed refund amount.</p>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={exitForm.refundPaid}
                onChange={e => setExitForm(p => ({ ...p, refundPaid: e.target.checked }))}
                className="w-4 h-4 accent-emerald-500" />
              <span className="text-sm font-medium text-gray-700">Refund already paid</span>
            </label>

            {exitForm.refundPaid && (
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Refund Date</label>
                <input type="date" value={exitForm.refundDate}
                  onChange={e => setExitForm(p => ({ ...p, refundDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button onClick={saveExit}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-all text-sm">
                🚪 Confirm Exit
              </button>
              <Btn variant="secondary" onClick={() => { setExitId(null); setExitForm(BLANK_EXIT); }} className="flex-1 py-2.5">Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* ── VIEW MEMBER DETAIL MODAL ── */}
      {viewId && viewMember && (
        <Modal title={`Member Details — ${viewMember.name}`} onClose={() => setViewId(null)}>
          <div className="space-y-4">
            {/* Profile */}
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <Avatar name={viewMember.name} size="lg" />
              <div>
                <div className="text-lg font-black text-slate-800">{viewMember.name}</div>
                <div className="text-sm text-gray-500">{viewMember.phone || "No phone"}</div>
                <div className="mt-1">
                  <Badge text={viewMember.active ? "Active" : "Left Group"} color={viewMember.active ? "green" : "gray"} />
                </div>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Join Date", value: viewMember.joinDate },
                { label: "Monthly Contrib", value: fmt(viewMember.monthlyContrib) },
                { label: "Total Paid", value: fmt(getMemberPaid(viewMember.id)), color: "text-emerald-600" },
                { label: "Months Paid", value: String(getMemberContribHistory(viewMember.id).filter(c => c.paid).length) },
                ...(viewMember.leftDate ? [{ label: "Left Date", value: viewMember.leftDate }] : []),
                ...(viewMember.leftReason ? [{ label: "Left Reason", value: viewMember.leftReason }] : []),
                ...(viewMember.refundAmount ? [{ label: "Refund Amount", value: fmt(viewMember.refundAmount), color: "text-rose-600" }] : []),
                ...(viewMember.refundAmount ? [{ label: "Refund Status", value: viewMember.refundPaid ? `Paid ${viewMember.refundDate || ""}` : "Pending", color: viewMember.refundPaid ? "text-emerald-600" : "text-amber-600" }] : []),
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white border border-gray-200 rounded-xl p-3">
                  <div className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-0.5">{label}</div>
                  <div className={`text-sm font-bold ${color || "text-slate-800"}`}>{value}</div>
                </div>
              ))}
            </div>

            {/* Contribution History */}
            <div>
              <div className="text-sm font-bold text-gray-700 mb-2">📋 Contribution History</div>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {getMemberContribHistory(viewMember.id).length === 0 ? (
                  <div className="text-sm text-gray-400 text-center py-4">No contributions found.</div>
                ) : getMemberContribHistory(viewMember.id).map((c, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-xs text-gray-500 font-medium">{c.month || `Entry ${i + 1}`}</span>
                    <span className="text-xs font-bold text-gray-700">{fmt(c.amount)}</span>
                    <Badge text={c.paid ? "Paid" : "Pending"} color={c.paid ? "green" : "gray"} />
                  </div>
                ))}
              </div>
            </div>

            <Btn variant="secondary" onClick={() => setViewId(null)} className="w-full py-2.5">Close</Btn>
          </div>
        </Modal>
      )}

      {/* ── MARK REFUND PAID MODAL ── */}
      {refundId && refundMember && (
        <Modal title="Mark Refund as Paid" onClose={() => setRefundId(null)}>
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800">
              Marking refund of <strong>{fmt(refundMember.refundAmount || 0)}</strong> as paid to <strong>{refundMember.name}</strong>.
            </div>
            <RefundDatePicker
              onConfirm={(date) => markRefundPaid(refundId, date)}
              onCancel={() => setRefundId(null)}
            />
          </div>
        </Modal>
      )}

      {/* ── DELETE CONFIRM ── */}
      {deleteConfirmId !== null && (
        <Modal title="Confirm Delete" onClose={() => setDeleteConfirmId(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to permanently delete this member? All their data will be lost.</p>
            <div className="flex gap-3">
              <Btn variant="secondary" className="flex-1" onClick={() => setDeleteConfirmId(null)}>Cancel</Btn>
              <button onClick={handleDelete} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 text-sm">
                🗑 Delete Permanently
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Small sub-component for refund date picker
function RefundDatePicker({ onConfirm, onCancel }: { onConfirm: (date: string) => void; onCancel: () => void }) {
  const [date, setDate] = useState(today());
  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium text-gray-700 block mb-1">Refund Date</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
      </div>
      <div className="flex gap-3">
        <button onClick={() => onConfirm(date)}
          className="flex-1 px-4 py-2.5 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 text-sm">
          ✓ Confirm Refund Paid
        </button>
        <Btn variant="secondary" onClick={onCancel} className="flex-1 py-2.5">Cancel</Btn>
      </div>
    </div>
  );
} 