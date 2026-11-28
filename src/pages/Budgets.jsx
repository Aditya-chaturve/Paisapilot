import { useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, EXPENSE_CATEGORIES, currentMonthKey, monthLabel, groupByCategory } from '../lib/utils';
import { Progress, Modal, Empty, CategoryIcon } from '../components/ui';
import { api } from '../lib/api';

function alertLevel(pct) { return pct >= 100 ? { t: 'Budget exceeded', c: '#FF5B6A' } : pct >= 90 ? { t: '90% used — almost there', c: '#FF8A5B' } : pct >= 75 ? { t: '75% used', c: '#FFC24B' } : pct >= 50 ? { t: 'Halfway there', c: '#4EA8FF' } : null; }

export default function Budgets() {
  const { profile, transactions, budgets, customCategories, refresh } = useData();
  const sym = profile?.currency || '₹';
  const [month, setMonth] = useState(currentMonthKey());
  const [modal, setModal] = useState(null);
  const move = (d) => { const [y, m] = month.split('-').map(Number); const dt = new Date(y, m - 1 + d, 1); setMonth(`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}`); };
  const monthBudgets = budgets.filter(b => b.month === month);
  const monthTx = transactions.filter(t => t.type === 'expense' && (t.txn_date || '').startsWith(month));
  const byCat = groupByCategory(monthTx);
  const spentOf = (c) => byCat.find(x => x.category === c)?.amount || 0;
  const totalBudget = monthBudgets.reduce((a,b)=>a+num(b.amount),0);
  const totalSpent = monthTx.reduce((a,t)=>a+num(t.amount),0);
  const unbudgeted = byCat.filter(c => !monthBudgets.some(b => b.category === c.category));
  const save = async (e) => { e.preventDefault(); await api('/api/budgets', { method: 'POST', body: JSON.stringify({ month, category: modal.category, amount: modal.amount }) }); setModal(null); refresh(); };
  const copyPrev = async () => {
    const [y, m] = month.split('-').map(Number); const dt = new Date(y, m - 2, 1); const prev = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}`;
    const prevB = budgets.filter(b => b.month === prev);
    if (!prevB.length) return alert(`No budgets found for ${monthLabel(prev)} to copy.`);
    await Promise.all(prevB.map(b => api('/api/budgets', { method: 'POST', body: JSON.stringify({ month, category: b.category, amount: b.amount }) })));
    refresh();
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Budgets</h1><p className="text-sm text-[var(--muted)]">Allocated vs actual, updated automatically from your transactions.</p></div>
        <div className="flex-1" />
        <div className="flex items-center gap-1.5"><button onClick={() => move(-1)} className="icon-btn"><ChevronLeft size={17} /></button><span className="font-bold text-sm min-w-36 text-center">{monthLabel(month)}</span><button onClick={() => move(1)} className="icon-btn"><ChevronRight size={17} /></button></div>
        <button onClick={() => setModal({ category: 'Food', amount: '' })} className="btn-primary !py-2 text-sm"><Plus size={15} /> Add budget</button>
      </div>
      <div className="card p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -right-14 -top-14 w-52 h-52 rounded-full bg-[#8165FF]/15 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row gap-5 sm:items-end">
          <div className="flex-1"><p className="text-sm text-[var(--muted)]">Monthly allowance plan — {monthLabel(month)}</p><p className="text-3xl sm:text-4xl font-extrabold mt-1">{fmt(totalSpent, sym)} <span className="text-base font-semibold text-[var(--muted)]">of {fmt(totalBudget || num(profile?.monthly_allowance), sym)} spent</span></p>
          <div className="mt-3 max-w-md"><Progress pct={(totalBudget || num(profile?.monthly_allowance)) ? totalSpent / (totalBudget || num(profile?.monthly_allowance)) * 100 : 0} h={10} /></div></div>
          <div className="flex gap-3"><div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Remaining</p><p className="font-extrabold">{fmt(Math.max((totalBudget || num(profile?.monthly_allowance)) - totalSpent, 0), sym)}</p></div><div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Savings target</p><p className="font-extrabold">{fmt(profile?.savings_target, sym)}</p></div></div>
        </div>
        {monthBudgets.length === 0 && <button onClick={copyPrev} className="link-btn mt-4">Copy last month's budgets →</button>}
      </div>
      {monthBudgets.length === 0 ? <div className="card"><Empty title={`No budgets for ${monthLabel(month)}`} sub="Add category budgets — Food, Mess, Transport… — and Pilot will watch them for you." action={<button onClick={() => setModal({ category: 'Food', amount: '' })} className="btn-primary mt-3 !py-2 text-sm">Add first budget</button>} /></div>
      : <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {monthBudgets.map(b => { const spent = spentOf(b.category); const pct = num(b.amount) ? spent / num(b.amount) * 100 : 0; const al = alertLevel(pct); return (
          <div key={b.id} className="card p-5">
            <div className="flex items-center gap-3"><CategoryIcon category={b.category} /><p className="font-bold flex-1">{b.category}</p>
              <button onClick={() => setModal({ category: b.category, amount: String(b.amount) })} className="icon-btn"><Pencil size={14} /></button>
              <button onClick={async () => { if (confirm(`Remove the ${b.category} budget?`)) { await api('/api/budgets', { method: 'DELETE', body: JSON.stringify({ id: b.id }) }); refresh(); } }} className="icon-btn"><Trash2 size={14} /></button></div>
            <p className="mt-3"><span className="text-2xl font-extrabold">{fmt(spent, sym)}</span> <span className="text-sm text-[var(--muted)]">/ {fmt(b.amount, sym)}</span></p>
            <div className="mt-2.5"><Progress pct={pct} /></div>
            <div className="flex justify-between text-xs text-[var(--muted)] mt-2"><span>{Math.round(pct)}% used</span><span>{pct >= 100 ? `${fmt(spent - num(b.amount), sym)} over` : `${fmt(num(b.amount) - spent, sym)} left`}</span></div>
            {al && <p className="mt-3 text-xs font-semibold flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ color: al.c, background: al.c + '18' }}><AlertTriangle size={13} /> {al.t}</p>}
          </div> ); })}
      </div>}
      {unbudgeted.length > 0 && <div className="card p-5"><h3 className="font-bold mb-1">Spending without a budget</h3><p className="text-xs text-[var(--muted)] mb-3">These categories have expenses this month but no budget set.</p><div className="flex flex-wrap gap-2">{unbudgeted.map(c => <button key={c.category} onClick={() => setModal({ category: c.category, amount: '' })} className="chip">{c.category}: {fmt(c.amount, sym)} · + set budget</button>)}</div></div>}
      {modal && <Modal title={`${monthBudgets.some(b => b.category === modal.category) ? 'Edit' : 'Add'} budget — ${monthLabel(month)}`} onClose={() => setModal(null)}>
        <form onSubmit={save} className="space-y-4">
          <div><label className="lbl">Category</label><select value={modal.category} onChange={e => setModal({ ...modal, category: e.target.value })} className="inp">{[...EXPENSE_CATEGORIES, ...customCategories.map(c=>c.name)].map(c => <option key={c}>{c}</option>)}</select></div>
          <div><label className="lbl">Monthly amount ({sym})</label><input required type="number" min="0" value={modal.amount} onChange={e => setModal({ ...modal, amount: e.target.value })} placeholder="e.g. 3000" className="inp" /></div>
          <p className="text-xs text-[var(--muted)]">Pilot alerts you at 50%, 75%, 90% and 100% utilization.</p>
          <div className="flex gap-2"><button type="button" onClick={() => setModal(null)} className="btn-ghost flex-1">Cancel</button><button className="btn-primary flex-1">Save budget</button></div>
        </form></Modal>}
    </div>
  );
}
