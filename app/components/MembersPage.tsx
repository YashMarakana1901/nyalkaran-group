"use client";
import React, { useState, ChangeEvent } from "react";
import { Badge, Modal, Avatar, Btn, Input, SectionHeader } from '@/app/components/UI';
import { fmt, calcOutstanding, today } from '@/utils/data';

type Member = {
  id: number;
  name: string;
  phone: string;
  joinDate: string;
  monthlyContrib: number;
  active: boolean;
};

type Contribution = {
  memberId: number;
  amount: number;
  paid: boolean;
};

type Loan = {
  memberId: number;
  status: "active" | "closed";
  // Add other loan properties as needed
  [key: string]: any;
};

type FormState = {
  name: string;
  phone: string;
  joinDate: string;
  monthlyContrib: number | string;
};

type EditFormState = Partial<Member> & { monthlyContrib?: number | string };

type MembersPageProps = {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  contributions: Contribution[];
  loans: Loan[];
};

const BLANK: FormState = { name: "", phone: "", joinDate: today(), monthlyContrib: 1500 };

export default function MembersPage({ members, setMembers, contributions, loans }: MembersPageProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [editForm, setEditForm] = useState<EditFormState>({});
  const [search, setSearch] = useState("");

  const f = (k: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const ef = (k: keyof EditFormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setEditForm((p) => ({ ...p, [k]: e.target.value }));

  const addMember = () => {
    if (!form.name.trim()) return;
    setMembers((p) => [
      ...p,
      {
        ...form,
        id: Date.now(),
        active: true,
        monthlyContrib: Number(form.monthlyContrib) || 1500,
      },
    ]);
    setForm(BLANK);
    setAddOpen(false);
  };

  const openEdit = (m: Member) => {
    setEditForm({ ...m });
    setEditId(m.id);
  };

  const saveEdit = () => {
    setMembers((p: any) =>
      p.map((m: any) =>
        m.id === editId
          ? {
              ...editForm,
              monthlyContrib: Number(editForm.monthlyContrib) || 1500,
            }
          : m
      )
    );
    setEditId(null);
  };

  const toggle = (id: number) =>
    setMembers((p) => p.map((m) => (m.id === id ? { ...m, active: !m.active } : m)));

  const filtered = members.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search members…"
        className="border border-gray-200 rounded-xl px-4 py-2 text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-amber-400" />
      <Btn onClick={() => setAddOpen(true)} className="whitespace-nowrap">+ Add Member</Btn>
    </div>

    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {["#", "Name", "Phone", "Joined", "Monthly", "Total Paid", "Loan", "Status", "Actions"].map(h => (
                <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((m, i) => {
              const paid = contributions.filter(c => c.memberId === m.id && c.paid).reduce((a, c) => a + c.amount, 0);
              const loan = loans.find(l => l.memberId === m.id && l.status === "active");
              return (
                <tr key={m.id + "-" + i} className="border-b border-gray-200 last:border-0 hover:bg-gray-50/70 transition-colors">
                  <td className="px-3 py-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar name={m.name} />
                      <span className="font-medium text-gray-800">{m.name}</span>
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
                  <td className="px-3 py-3 text-emerald-600 font-medium">{paid > 0 ? fmt(paid) : <span className="text-gray-300">—</span>}</td>
                  <td className="px-3 py-3">
                    {loan
                      ? <div><Badge text="Has Loan" color="amber" /><div className="text-xs text-gray-400 mt-0.5">{fmt(calcOutstanding(loan))} left</div></div>
                      : <span className="text-gray-300 text-xs">—</span>}
                  </td>
                  <td className="px-3 py-3">
                    <Badge text={m.active ? "Active" : "Inactive"} color={m.active ? "green" : "gray"} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => openEdit(m)} className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-all">Edit</button>
                      <button onClick={() => toggle(m.id)} className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-all ${m.active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>
                        {m.active ? "Off" : "On"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

    {/* Add Member Modal */}
    {addOpen && (
      <Modal title="Add New Member" onClose={() => { setAddOpen(false); setForm(BLANK); }}>
        <div className="space-y-3">
          <Input label="Full Name *" value={form.name} onChange={f("name")} placeholder="Member name" />
          <Input label="Phone Number" type="text" value={form.phone} onChange={f("phone")} placeholder="10-digit number" />
          <Input label="Join Date" type="date" value={form.joinDate} onChange={f("joinDate")} />
          <Input label="Monthly Contribution (₹)" type="number" value={form.monthlyContrib} onChange={f("monthlyContrib")} hint="Default ₹1,500 — set custom amount if different" />
          <div className="flex gap-3 pt-2">
            <Btn onClick={addMember} className="flex-1 py-2.5 text-center">Add Member</Btn>
            <Btn variant="secondary" onClick={() => { setAddOpen(false); setForm(BLANK); }} className="flex-1 py-2.5 text-center">Cancel</Btn>
          </div>
        </div>
      </Modal>
    )}

    {/* Edit Member Modal */}
    {editId && (
      <Modal title={`Edit — ${editForm.name}`} onClose={() => setEditId(null)}>
        <div className="space-y-3">
          <Input label="Full Name" value={editForm.name || ""} onChange={ef("name")} />
          <Input label="Phone Number" value={editForm.phone || ""} onChange={ef("phone")} />
          <Input label="Join Date" type="date" value={editForm.joinDate || ""} onChange={ef("joinDate")} />
          <Input label="Monthly Contribution (₹)" type="number" value={editForm.monthlyContrib || 1500} onChange={ef("monthlyContrib")} />
          <div className="flex gap-3 pt-2">
            <Btn onClick={saveEdit} className="flex-1 py-2.5 text-center">Save Changes</Btn>
            <Btn variant="secondary" onClick={() => setEditId(null)} className="flex-1 py-2.5 text-center">Cancel</Btn>
          </div>
        </div>
      </Modal>
    )}
  </div>
  );
}
