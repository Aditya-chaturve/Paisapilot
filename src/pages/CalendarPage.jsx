import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, StickyNote, Trash2, X, CalendarPlus } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, dstr, todayStr, niceDate, groupByCategory, addDaysStr } from '../lib/utils';
import { TxnRow, Progress, Empty, Donut } from '../components/ui';
import { api } from '../lib/api';

function heatColor(v, max) {
  if (!v) return 'transparent';
  const r = v / max;
  return r < 0.25 ? 'rgba(129,101,255,.14)' : r < 0.5 ? 'rgba(129,101,255,.28)' : r < 0.75 ? 'rgba(255,138,91,.35)' : 'rgba(255,91,106,.45)';
}

export default function CalendarPage() {
  const { profile, transactions, payments, notes, openAdd, openEdit, refresh, stats } = useData();
  const sym = profile?.currency || '₹';
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [view, setViewMode] = useState('month');
  const [selected, setSelected] = useState(todayStr());
  const [note, setNote] = useState('');
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const byDate = useMemo(() => { const m = {}; transactions.forEach(t => { (m[t.txn_date] = m[t.txn_date] || []).push(t); }); return m; }, [transactions]);
  const expOn = (ds) => (byDate[ds] || []).filter(t => t.type === 'expense').reduce((a,t)=>a+num(t.amount),0);
  const incOn = (ds) => (byDate[ds] || []).filter(t => t.type === 'income').reduce((a,t)=>a+num(t.amount),0);
  const payOn = (ds) => payments.filter(p => p.due_date === ds && p.status === 'pending');
  const monthMax = useMemo(() => { let mx = 1; Object.entries(byDate).forEach(([ds, list]) => { if (ds.startsWith(`${year}-${String(month+1).padStart(2,'0')}`)) mx = Math.max(mx, list.filter(t=>t.type==='expense').reduce((a,t)=>a+num(t.amount),0)); }); return mx; }, [byDate, year, month]);
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const move = (dir) => { if (view === 'year') setCursor(new Date(year + dir, 0, 1)); else if (view === 'week' || view === 'day') setSelected(addDaysStr(selected, dir * (view === 'week' ? 7 : 1))); else setCursor(new Date(year, month + dir, 1)); };
  const selTx = byDate[selected] || []; const selExp = expOn(selected); const selInc = incOn(selected);
  const dayNotes = notes.filter(n => n.note_date === selected);
  const dailyBudget = stats.daysInMonth ? stats.budgetTotal / stats.daysInMonth : 0;
  const weekStart = useMemo(() => { const d = new Date(selected + 'T00:00'); d.setDate(d.getDate() - d.getDay()); return dstr(d); }, [selected]);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysStr(weekStart, i));
  const title = view === 'year' ? String(year) : view === 'month' ? cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : view === 'week' ? `Week of ${niceDate(weekStart)}` : niceDate(selected);
  const addNote = async () => { if (!note.trim()) return; await api('/api/notes', { method: 'POST', body: JSON.stringify({ note_date: selected, content: note.trim() }) }); setNote(''); refresh(); };
  const DayDetail = () => (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-extrabold text-lg">{niceDate(selected)}</h3><p className="text-xs text-[var(--muted)]">{new Date(selected + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long' })}</p></div>
        <button onClick={() => openAdd('expense', selected)} className="btn-primary !py-2 text-sm"><Plus size={15} /> Add here</button>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-4">
        <div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Income</p><p className="font-extrabold text-[#21C78A]">{fmt(selInc, sym)}</p></div>
        <div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Expenses</p><p className="font-extrabold">{fmt(selExp, sym)}</p></div>
        <div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Net</p><p className={`font-extrabold ${selInc - selExp >= 0 ? 'text-[#21C78A]' : 'text-[#FF8A94]'}`}>{fmt(selInc - selExp, sym)}</p></div>
      </div>
      {dailyBudget > 0 && <div className="mt-4"><div className="flex justify-between text-xs text-[var(--muted)] mb-1.5"><span>Daily budget status</span><span>{fmt(selExp, sym)} / {fmt(Math.round(dailyBudget), sym)} · {Math.round(selExp / dailyBudget * 100)}%</span></div><Progress pct={selExp / dailyBudget * 100} /></div>}
      {payOn(selected).length > 0 && <div className="mt-4 rounded-xl border border-[#FFC24B]/40 bg-[#FFC24B]/10 p-3 text-sm"><p className="font-bold text-[#FFC24B] mb-1">Payments due this day</p>{payOn(selected).map(p => <p key={p.id} className="flex justify-between py-0.5"><span>{p.title}</span><b>{fmt(p.amount, sym)}</b></p>)}</div>}
      <div className="mt-4">
        {selTx.length === 0 ? <Empty title="No activity this day" sub="Add a transaction dated here to see the breakdown." /> : <div className="divide-y divide-[var(--border)]">{selTx.map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div>}
      </div>
      {selExp > 0 && <div className="mt-4 pt-4 border-t border-[var(--border)]"><p className="font-bold text-sm mb-3">Category breakdown</p><Donut data={groupByCategory(selTx.filter(t=>t.type==='expense'))} sym={sym} size={140} /></div>}
      <div className="mt-5 pt-4 border-t border-[var(--border)]">
        <p className="font-bold text-sm flex items-center gap-2"><StickyNote size={15} className="text-[#8165FF]" /> Notes & reminders</p>
        {dayNotes.map(n => <div key={n.id} className="flex gap-2 items-start mt-2.5 rounded-xl bg-[var(--input)] border border-[var(--border)] p-3 text-sm"><span className="flex-1">{n.content}</span><button onClick={async () => { await api('/api/notes', { method: 'DELETE', body: JSON.stringify({ id: n.id }) }); refresh(); }} className="icon-btn"><Trash2 size={14} /></button></div>)}
        <div className="flex gap-2 mt-3"><input value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && addNote()} placeholder="Add a note for this day…" className="inp flex-1" /><button onClick={addNote} className="btn-primary !py-2 text-sm">Add</button></div>
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Financial Calendar</h1><p className="text-sm text-[var(--muted)]">Every day, exactly where the money went. Hotter colour = heavier spending day.</p></div>
        <div className="flex-1" />
        <div className="flex p-1 rounded-xl bg-[var(--input)] border border-[var(--border)]">{['month','week','day','year'].map(v => <button key={v} onClick={() => setViewMode(v)} className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold capitalize ${view === v ? 'bg-[#8165FF] text-white' : 'text-[var(--muted)]'}`}>{v}</button>)}</div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => move(-1)} className="icon-btn !p-2.5"><ChevronLeft size={18} /></button>
        <h2 className="font-extrabold text-lg flex-1 text-center sm:text-left">{title}</h2>
        <button onClick={() => { setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelected(todayStr()); }} className="btn-ghost !py-1.5 text-xs">Today</button>
        <button onClick={() => move(1)} className="icon-btn !p-2.5"><ChevronRight size={18} /></button>
      </div>
      {view === 'month' && (
        <div className="grid lg:grid-cols-5 gap-4 items-start">
          <div className="card p-3 sm:p-4 lg:col-span-3">
            <div className="grid grid-cols-7 text-center text-[11px] font-bold text-[var(--muted)] pb-2">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <span key={d}>{d}</span>)}</div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />;
                const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const e = expOn(ds), inc = incOn(ds); const pays = payOn(ds).length;
                return (
                  <button key={i} onClick={() => setSelected(ds)} className={`relative rounded-xl border p-1.5 sm:p-2 min-h-[64px] sm:min-h-[84px] text-left transition hover:border-[#8165FF] ${selected === ds ? 'border-[#8165FF] ring-2 ring-[#8165FF]/40' : 'border-[var(--border)]'}`} style={{ background: heatColor(e, monthMax) }}>
                    <span className={`text-xs sm:text-sm font-bold ${ds === todayStr() ? 'bg-[#8165FF] text-white px-1.5 py-0.5 rounded-md' : ''}`}>{d}</span>
                    {e > 0 && <span className="block text-[10px] sm:text-[11px] font-bold mt-1 truncate">−{fmt(e, sym)}</span>}
                    {inc > 0 && <span className="block text-[10px] sm:text-[11px] font-bold text-[#21C78A] truncate">+{fmt(inc, sym)}</span>}
                    <span className="absolute bottom-1.5 left-1.5 flex gap-1">{(byDate[ds] || []).slice(0,3).map((t, j) => <span key={j} className="w-1.5 h-1.5 rounded-full" style={{ background: t.type === 'income' ? '#21C78A' : '#8165FF' }} />)}{pays > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#FFC24B]" />}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 mt-4 text-[11px] text-[var(--muted)]"><span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'rgba(129,101,255,.14)' }} /> Light day</span><span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'rgba(255,91,106,.45)' }} /> Heavy day</span><span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#21C78A]" /> Income</span><span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#FFC24B]" /> Payment due</span></div>
          </div>
          <div className="lg:col-span-2"><DayDetail /></div>
        </div>
      )}
      {view === 'week' && (
        <div className="grid lg:grid-cols-5 gap-4 items-start">
          <div className="lg:col-span-3 grid sm:grid-cols-2 gap-3">
            {weekDays.map(ds => (
              <button key={ds} onClick={() => setSelected(ds)} className={`card p-4 text-left ${selected === ds ? '!border-[#8165FF]' : ''}`}>
                <p className="font-bold text-sm">{new Date(ds + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long' })} <span className="text-[var(--muted)] font-medium">· {niceDate(ds)}</span></p>
                <p className="text-xs mt-1"><span className="text-[#21C78A] font-bold">+{fmt(incOn(ds), sym)}</span> · <span className="font-bold">−{fmt(expOn(ds), sym)}</span></p>
                <div className="mt-2 space-y-1">{(byDate[ds] || []).slice(0,4).map(t => <p key={t.id} className="text-xs flex justify-between gap-2"><span className="truncate">{t.title}</span><span className={t.type==='income'?'text-[#21C78A] font-bold':'font-bold'}>{fmt(t.amount, sym)}</span></p>)}{(byDate[ds] || []).length === 0 && <p className="text-xs text-[var(--muted)]">No transactions</p>}</div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-2"><DayDetail /></div>
        </div>
      )}
      {view === 'day' && <div className="max-w-2xl mx-auto w-full"><DayDetail /></div>}
      {view === 'year' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 12 }, (_, m) => {
            const key = `${year}-${String(m+1).padStart(2,'0')}`;
            const mTx = transactions.filter(t => (t.txn_date || '').startsWith(key));
            const inc = mTx.filter(t=>t.type==='income').reduce((a,t)=>a+num(t.amount),0); const exp = mTx.filter(t=>t.type==='expense').reduce((a,t)=>a+num(t.amount),0);
            const maxDay = Math.max(...Array.from({length: new Date(year, m+1, 0).getDate()}, (_,i) => expOn(`${key}-${String(i+1).padStart(2,'0')}`)), 1);
            return (
              <button key={m} onClick={() => { setCursor(new Date(year, m, 1)); setViewMode('month'); }} className="card p-4 text-left hover:!border-[#8165FF] transition">
                <p className="font-extrabold">{new Date(year, m, 1).toLocaleDateString('en-IN', { month: 'long' })}</p>
                <p className="text-xs mt-1"><span className="text-[#21C78A] font-bold">In {fmt(inc, sym)}</span> · <span className="font-bold">Out {fmt(exp, sym)}</span> · <span className={inc-exp>=0?'text-[#21C78A]':'text-[#FF8A94]'}>Net {fmt(inc-exp, sym)}</span></p>
                <div className="flex flex-wrap gap-[3px] mt-3">{Array.from({length: new Date(year, m+1, 0).getDate()}, (_,i) => { const v = expOn(`${key}-${String(i+1).padStart(2,'0')}`); return <span key={i} className="w-3.5 h-3.5 rounded-[4px] border border-[var(--border)]" style={{ background: v ? heatColor(v, maxDay) : 'transparent' }} title={`${key}-${String(i+1).padStart(2,'0')}: ${fmt(v, sym)}`} />; })}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
