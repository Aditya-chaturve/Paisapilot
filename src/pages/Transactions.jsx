import { useState, useMemo } from 'react';
import { Search, Plus, Download, ArrowUpDown } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, EXPENSE_CATEGORIES, INCOME_CATEGORIES, niceDate, downloadCSV } from '../lib/utils';
import { TxnRow, Empty } from '../components/ui';

export default function Transactions() {
  const { profile, transactions, customCategories, openAdd, openEdit } = useData();
  const sym = profile?.currency || '₹';
  const [q, setQ] = useState(''); const [type, setType] = useState('all'); const [cat, setCat] = useState('all'); const [month, setMonth] = useState('all'); const [sort, setSort] = useState('date-desc');
  const months = useMemo(() => [...new Set(transactions.map(t => (t.txn_date || '').slice(0,7)))].filter(Boolean).sort().reverse(), [transactions]);
  const allCats = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, ...customCategories.map(c => c.name)];
  const filtered = useMemo(() => {
    let list = transactions.filter(t =>
      (type === 'all' || t.type === type) && (cat === 'all' || t.category === cat) && (month === 'all' || (t.txn_date || '').startsWith(month)) &&
      (!q || `${t.title} ${t.category} ${t.description || ''} ${t.payment_method}`.toLowerCase().includes(q.toLowerCase())));
    const s = { 'date-desc': (a,b) => b.txn_date.localeCompare(a.txn_date) || b.id - a.id, 'date-asc': (a,b) => a.txn_date.localeCompare(b.txn_date), 'amt-desc': (a,b) => num(b.amount) - num(a.amount), 'amt-asc': (a,b) => num(a.amount) - num(b.amount), cat: (a,b) => a.category.localeCompare(b.category) };
    return [...list].sort(s[sort]);
  }, [transactions, q, type, cat, month, sort]);
  const groups = useMemo(() => { const g = {}; filtered.forEach(t => { (g[t.txn_date] = g[t.txn_date] || []).push(t); }); return Object.entries(g); }, [filtered]);
  const inc = filtered.filter(t => t.type==='income').reduce((a,t)=>a+num(t.amount),0); const exp = filtered.filter(t => t.type==='expense').reduce((a,t)=>a+num(t.amount),0);
  const exportCSV = () => downloadCSV('paisapilot-transactions.csv', [['Date','Time','Title','Category','Type','Amount','Payment method','Notes','Recurring'], ...filtered.map(t => [t.txn_date, t.txn_time, t.title, t.category, t.type, t.amount, t.payment_method, t.description, t.is_recurring ? 'Yes' : 'No'])]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Transactions</h1><p className="text-sm text-[var(--muted)]">{filtered.length} records · In {fmt(inc, sym)} · Out {fmt(exp, sym)} · Net {fmt(inc - exp, sym)}</p></div>
        <div className="flex-1" />
        <button onClick={exportCSV} className="btn-ghost !py-2 text-sm"><Download size={15} /> CSV</button>
        <button onClick={() => openAdd('income')} className="btn-ghost !py-2 text-sm"><Plus size={15} /> Income</button>
        <button onClick={() => openAdd('expense')} className="btn-primary !py-2 text-sm"><Plus size={15} /> Expense</button>
      </div>
      <div className="card p-3 sm:p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search title, category, notes, payment method…" className="inp !pl-9" /></div>
        <select value={type} onChange={e => setType(e.target.value)} className="inp md:w-36"><option value="all">All types</option><option value="expense">Expenses</option><option value="income">Income</option></select>
        <select value={cat} onChange={e => setCat(e.target.value)} className="inp md:w-44"><option value="all">All categories</option>{allCats.map(c => <option key={c}>{c}</option>)}</select>
        <select value={month} onChange={e => setMonth(e.target.value)} className="inp md:w-40"><option value="all">All months</option>{months.map(m => <option key={m} value={m}>{m}</option>)}</select>
        <select value={sort} onChange={e => setSort(e.target.value)} className="inp md:w-44"><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amt-desc">Amount: high → low</option><option value="amt-asc">Amount: low → high</option><option value="cat">Category A–Z</option></select>
      </div>
      {filtered.length === 0 ? <div className="card"><Empty title="No transactions match" sub="Try different filters, or add a new transaction." action={<button onClick={() => openAdd('expense')} className="btn-primary mt-3 !py-2 text-sm">Add expense</button>} /></div>
      : sort === 'date-desc' || sort === 'date-asc' ? groups.map(([date, list]) => (
        <div key={date} className="card px-3 sm:px-4 py-2">
          <div className="flex justify-between items-center pt-2 px-2"><p className="text-sm font-bold">{niceDate(date)}</p><p className="text-xs text-[var(--muted)]">Day total: −{fmt(list.filter(t=>t.type==='expense').reduce((a,t)=>a+num(t.amount),0), sym)}{list.some(t=>t.type==='income') ? ` · +${fmt(list.filter(t=>t.type==='income').reduce((a,t)=>a+num(t.amount),0), sym)}` : ''}</p></div>
          <div className="divide-y divide-[var(--border)]">{list.map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div>
        </div>
      )) : <div className="card px-3 sm:px-4 py-2 divide-y divide-[var(--border)]">{filtered.map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div>}
      <p className="text-xs text-[var(--muted)] flex items-center gap-1.5"><ArrowUpDown size={13} /> Tip: click any transaction to edit or delete it. Everything is saved permanently to your account.</p>
    </div>
  );
}
