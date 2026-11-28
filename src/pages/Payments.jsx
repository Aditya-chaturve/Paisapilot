import { useState } from 'react';
import { Plus, CheckCircle2, Trash2, Pencil, AlertTriangle, CalendarClock } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, todayStr, niceDate, addDaysStr, EXPENSE_CATEGORIES } from '../lib/utils';
import { Modal, Empty, CategoryIcon } from '../components/ui';
import { api } from '../lib/api';

const FREQS = ['One-time','Weekly','Monthly','Quarterly','Yearly'];
function nextDate(ds, freq) { const [y,m,d] = ds.split('-').map(Number); const dt = new Date(y,m-1,d); if (freq==='Weekly') dt.setDate(dt.getDate()+7); else if (freq==='Monthly') dt.setMonth(dt.getMonth()+1); else if (freq==='Quarterly') dt.setMonth(dt.getMonth()+3); else if (freq==='Yearly') dt.setFullYear(dt.getFullYear()+1); return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`; }

export default function Payments() {
  const { profile, payments, refresh } = useData();
  const sym = profile?.currency || '₹';
  const [modal, setModal] = useState(null); const [busyId, setBusyId] = useState(null);
  const today = todayStr();
  const pending = payments.filter(p => p.status === 'pending');
  const overdue = pending.filter(p => p.due_date < today);
  const dueSoon = pending.filter(p => p.due_date >= today && p.due_date <= addDaysStr(today, 7));
  const later = pending.filter(p => p.due_date > addDaysStr(today, 7));
  const paid = payments.filter(p => p.status === 'paid');
  const save = async (e) => { e.preventDefault(); if (modal.id) await api('/api/payments', { method: 'PUT', body: JSON.stringify(modal) }); else await api('/api/payments', { method: 'POST', body: JSON.stringify(modal) }); setModal(null); refresh(); };
  const markPaid = async (p) => {
    if (!confirm(`Mark "${p.title}" as paid? An expense of ${fmt(p.amount, sym)} will be added to your transactions${p.frequency !== 'One-time' ? ' and the next occurrence will be scheduled' : ''}.`)) return;
    setBusyId(p.id);
    try {
      await api('/api/payments', { method: 'PUT', body: JSON.stringify({ id: p.id, status: 'paid' }) });
      await api('/api/transactions', { method: 'POST', body: JSON.stringify({ type: 'expense', title: p.title, amount: p.amount, category: p.category, txn_date: today, payment_method: 'UPI', description: 'Paid via Payments centre', is_recurring: p.frequency !== 'One-time' }) });
      if (p.frequency !== 'One-time') await api('/api/payments', { method: 'POST', body: JSON.stringify({ title: p.title, amount: p.amount, due_date: nextDate(p.due_date, p.frequency), frequency: p.frequency, category: p.category, reminder_days: p.reminder_days }) });
      await refresh();
    } finally { setBusyId(null); }
  };
  const Section = ({ title, list, accent }) => list.length > 0 && (
    <div><h3 className="font-bold text-sm mb-2.5 flex items-center gap-2">{accent}{title} <span className="text-[var(--muted)] font-medium">· {fmt(list.reduce((a,p)=>a+num(p.amount),0), sym)}</span></h3>
    <div className="grid sm:grid-cols-2 gap-3">{list.map(p => { const days = Math.round((new Date(p.due_date) - new Date(today)) / 86400000); return (
      <div key={p.id} className="card p-4 flex items-center gap-3">
        <CategoryIcon category={p.category} />
        <div className="flex-1 min-w-0"><p className="font-bold truncate">{p.title}</p><p className="text-xs text-[var(--muted)]">{niceDate(p.due_date)} · {p.frequency} · {p.category}</p><p className={`text-xs font-semibold ${p.status==='paid' ? 'text-[#21C78A]' : days < 0 ? 'text-[#FF5B6A]' : days <= 3 ? 'text-[#FFC24B]' : 'text-[var(--muted)]'}`}>{p.status === 'paid' ? 'Paid' : days < 0 ? `Overdue by ${-days} day(s)` : days === 0 ? 'Due today' : `Due in ${days} day(s)`}</p></div>
        <p className="font-extrabold">{fmt(p.amount, sym)}</p>
        {p.status === 'pending' && <button disabled={busyId === p.id} onClick={() => markPaid(p)} className="btn-primary !py-1.5 !px-3 text-xs" style={{ background: '#21C78A' }}><CheckCircle2 size={14} /> Pay</button>}
        <button onClick={() => setModal({ ...p, amount: String(p.amount) })} className="icon-btn"><Pencil size={14} /></button>
        <button onClick={async () => { if (confirm('Delete this payment?')) { await api('/api/payments', { method: 'DELETE', body: JSON.stringify({ id: p.id }) }); refresh(); } }} className="icon-btn"><Trash2 size={14} /></button>
      </div> ); })}</div></div>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Payments</h1><p className="text-sm text-[var(--muted)]">Rent, hostel fees, bills, recharge and subscriptions — never miss a due date.</p></div>
        <div className="flex-1" /><button onClick={() => setModal({ title: '', amount: '', due_date: today, frequency: 'Monthly', category: 'Utilities', reminder_days: 3 })} className="btn-primary !py-2 text-sm"><Plus size={15} /> Schedule payment</button>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="card p-4"><p className="text-xs text-[var(--muted)]">Overdue</p><p className="text-xl font-extrabold text-[#FF5B6A] mt-1">{overdue.length} · {fmt(overdue.reduce((a,p)=>a+num(p.amount),0), sym)}</p></div>
        <div className="card p-4"><p className="text-xs text-[var(--muted)]">Due in 7 days</p><p className="text-xl font-extrabold text-[#FFC24B] mt-1">{dueSoon.length} · {fmt(dueSoon.reduce((a,p)=>a+num(p.amount),0), sym)}</p></div>
        <div className="card p-4"><p className="text-xs text-[var(--muted)]">All upcoming</p><p className="text-xl font-extrabold mt-1">{pending.length} · {fmt(pending.reduce((a,p)=>a+num(p.amount),0), sym)}</p></div>
      </div>
      {payments.length === 0 ? <div className="card"><Empty title="No payments scheduled" sub="Add your hostel fee, rent, Wi-Fi bill or Netflix — Pilot will remind you before they're due." action={<button onClick={() => setModal({ title: '', amount: '', due_date: today, frequency: 'Monthly', category: 'Utilities', reminder_days: 3 })} className="btn-primary mt-3 !py-2 text-sm">Schedule first payment</button>} /></div>
      : <><Section title="Overdue" list={overdue} accent={<AlertTriangle size={16} className="text-[#FF5B6A]" />} /><Section title="Due this week" list={dueSoon} accent={<CalendarClock size={16} className="text-[#FFC24B]" />} /><Section title="Coming later" list={later} accent={<CalendarClock size={16} className="text-[#8165FF]" />} /><Section title="Paid" list={paid} accent={<CheckCircle2 size={16} className="text-[#21C78A]" />} /></>}
      {modal && <Modal title={modal.id ? 'Edit payment' : 'Schedule payment'} onClose={() => setModal(null)}>
        <form onSubmit={save} className="space-y-4">
          <div><label className="lbl">Title *</label><input required value={modal.title} onChange={e => setModal({ ...modal, title: e.target.value })} placeholder="e.g. Hostel fees, Netflix, Mobile recharge" className="inp" /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="lbl">Amount ({sym})</label><input required type="number" min="0" value={modal.amount} onChange={e => setModal({ ...modal, amount: e.target.value })} className="inp" /></div><div><label className="lbl">Due date</label><input required type="date" value={modal.due_date} onChange={e => setModal({ ...modal, due_date: e.target.value })} className="inp" /></div></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="lbl">Repeats</label><select value={modal.frequency} onChange={e => setModal({ ...modal, frequency: e.target.value })} className="inp">{FREQS.map(f => <option key={f}>{f}</option>)}</select></div><div><label className="lbl">Category</label><select value={modal.category} onChange={e => setModal({ ...modal, category: e.target.value })} className="inp">{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div></div>
          <div><label className="lbl">Remind me (days before due date)</label><input type="number" min="0" max="30" value={modal.reminder_days} onChange={e => setModal({ ...modal, reminder_days: e.target.value })} className="inp" /></div>
          <div className="flex gap-2"><button type="button" onClick={() => setModal(null)} className="btn-ghost flex-1">Cancel</button><button className="btn-primary flex-1">Save payment</button></div>
        </form></Modal>}
    </div>
  );
}
