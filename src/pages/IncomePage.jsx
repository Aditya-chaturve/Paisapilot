import { Plus, Repeat } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, groupByCategory, currentMonthKey, monthLabel } from '../lib/utils';
import { TxnRow, Empty, Donut, Bars } from '../components/ui';

export default function IncomePage() {
  const { profile, transactions, openAdd, openEdit } = useData();
  const sym = profile?.currency || '₹';
  const income = transactions.filter(t => t.type === 'income');
  const mk = currentMonthKey();
  const thisMonth = income.filter(t => (t.txn_date || '').startsWith(mk));
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; months.push({ label: d.toLocaleDateString('en-IN', { month: 'short' }), income: income.filter(t => (t.txn_date||'').startsWith(k)).reduce((a,t)=>a+num(t.amount),0), expense: 0 }); }
  const recurring = income.filter(t => t.is_recurring);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Income</h1><p className="text-sm text-[var(--muted)]">Allowance, scholarships, stipends, freelancing — every rupee in.</p></div>
        <div className="flex-1" /><button onClick={() => openAdd('income')} className="btn-primary !py-2 text-sm !bg-[#21C78A]" style={{ background: 'linear-gradient(135deg,#21C78A,#159E6C)' }}><Plus size={15} /> Add income</button>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">This month</p><p className="text-xl sm:text-2xl font-extrabold text-[#21C78A] mt-1">{fmt(thisMonth.reduce((a,t)=>a+num(t.amount),0), sym)}</p><p className="text-[11px] text-[var(--muted)] mt-1">{monthLabel(mk)}</p></div>
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">All-time income</p><p className="text-xl sm:text-2xl font-extrabold mt-1">{fmt(income.reduce((a,t)=>a+num(t.amount),0), sym)}</p><p className="text-[11px] text-[var(--muted)] mt-1">{income.length} entries</p></div>
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">Expected monthly</p><p className="text-xl sm:text-2xl font-extrabold mt-1">{fmt(profile?.monthly_allowance, sym)}</p><p className="text-[11px] text-[var(--muted)] mt-1 truncate">{profile?.other_income || 'Allowance from home'}</p></div>
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3"><h3 className="font-bold mb-4">Income by month</h3><Bars data={months} sym={sym} /></div>
        <div className="card p-5 lg:col-span-2"><h3 className="font-bold mb-4">Income sources (all time)</h3><Donut data={groupByCategory(income)} sym={sym} /></div>
      </div>
      {recurring.length > 0 && <div className="card p-5"><h3 className="font-bold flex items-center gap-2 mb-2"><Repeat size={17} className="text-[#21C78A]" /> Recurring income</h3><div className="divide-y divide-[var(--border)]">{recurring.map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div></div>}
      <div className="card p-5"><h3 className="font-bold mb-2">Income history</h3>{income.length === 0 ? <Empty title="No income recorded yet" sub="Add your allowance, scholarship or stipend to start tracking." action={<button onClick={() => openAdd('income')} className="btn-primary mt-3 !py-2 text-sm">Add income</button>} /> : <div className="divide-y divide-[var(--border)]">{income.map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div>}</div>
    </div>
  );
}
