import { useState, useMemo } from 'react';
import { Download, Printer, Flame, CalendarDays } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, groupByCategory, currentMonthKey, monthLabel, niceDate, downloadCSV, todayStr, addDaysStr } from '../lib/utils';
import { Donut, Bars, AreaChart, Empty, Progress } from '../components/ui';

function prevMonthKey(key, n = 1) { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 - n, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }

export default function Analytics() {
  const { profile, transactions } = useData();
  const sym = profile?.currency || '₹';
  const [range, setRange] = useState('month');
  const data = useMemo(() => {
    const mk = currentMonthKey(); const today = todayStr();
    let from, to = '9999-12-31', label;
    if (range === 'month') { from = mk + '-01'; label = monthLabel(mk); }
    else if (range === 'last') { const p = prevMonthKey(mk); from = p + '-01'; to = mk + '-01'; label = monthLabel(p); }
    else if (range === '3m') { from = prevMonthKey(mk, 2) + '-01'; label = 'Last 3 months'; }
    else if (range === 'year') { from = `${new Date().getFullYear()}-01-01`; label = String(new Date().getFullYear()); }
    else { from = '0000-01-01'; label = 'All time'; }
    const inRange = transactions.filter(t => t.txn_date >= from && t.txn_date < to);
    const inc = inRange.filter(t => t.type==='income'); const exp = inRange.filter(t => t.type==='expense');
    const incSum = inc.reduce((a,t)=>a+num(t.amount),0); const expSum = exp.reduce((a,t)=>a+num(t.amount),0);
    const daily = {}; exp.forEach(t => { daily[t.txn_date] = (daily[t.txn_date] || 0) + num(t.amount); });
    const topDays = Object.entries(daily).map(([date, amount]) => ({ date, amount })).sort((a,b)=>b.amount-a.amount);
    const daysCount = Math.max(Object.keys(daily).length, 1);
    return { label, inc, exp, incSum, expSum, saved: incSum - expSum, cats: groupByCategory(exp), topDays, avgDaily: expSum / daysCount, inRange, biggest: [...exp].sort((a,b)=>num(b.amount)-num(a.amount))[0] };
  }, [transactions, range]);
  const monthlySeries = useMemo(() => { const arr = []; for (let i = 11; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth()-i); const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; arr.push({ label: d.toLocaleDateString('en-IN',{month:'short'}), income: transactions.filter(t=>t.type==='income' && (t.txn_date||'').startsWith(k)).reduce((a,t)=>a+num(t.amount),0), expense: transactions.filter(t=>t.type==='expense' && (t.txn_date||'').startsWith(k)).reduce((a,t)=>a+num(t.amount),0) }); } return arr; }, [transactions]);
  const last30 = useMemo(() => Array.from({ length: 30 }, (_, i) => { const ds = addDaysStr(todayStr(), -(29 - i)); return { label: ds.slice(8), value: transactions.filter(t => t.type==='expense' && t.txn_date === ds).reduce((a,t)=>a+num(t.amount),0) }; }), [transactions]);
  const weekday = useMemo(() => { const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; const sums = Array(7).fill(0); transactions.filter(t=>t.type==='expense').forEach(t => { sums[new Date(t.txn_date + 'T00:00').getDay()] += num(t.amount); }); return names.map((n, i) => ({ label: n, value: sums[i] })); }, [transactions]);
  const compare = useMemo(() => { const mk = currentMonthKey(); const pk = prevMonthKey(mk); const sum = (k, type) => transactions.filter(t => t.type === type && (t.txn_date||'').startsWith(k)).reduce((a,t)=>a+num(t.amount),0); return [{ k: pk, label: monthLabel(pk), income: sum(pk,'income'), expense: sum(pk,'expense') }, { k: mk, label: monthLabel(mk) + ' (so far)', income: sum(mk,'income'), expense: sum(mk,'expense') }]; }, [transactions]);
  const expenseChange = compare[0].expense ? ((compare[1].expense - compare[0].expense) / compare[0].expense * 100) : 0;
  const savingsRate = data.incSum ? Math.max((data.incSum - data.expSum) / data.incSum * 100, 0) : 0;
  const exportCSV = () => downloadCSV(`paisapilot-report-${range}.csv`, [['Date','Title','Category','Type','Amount','Payment method','Notes'], ...data.inRange.map(t => [t.txn_date, t.title, t.category, t.type, t.amount, t.payment_method, t.description])]);
  const exportSummary = () => downloadCSV(`paisapilot-category-summary.csv`, [['Category','Amount','Share %'], ...data.cats.map(c => [c.category, c.amount, data.expSum ? Math.round(c.amount/data.expSum*100) : 0])]);
  return (
    <div className="space-y-5 print-area">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Analytics & Reports</h1><p className="text-sm text-[var(--muted)]">{data.label} — computed live from your saved records.</p></div>
        <div className="flex-1" />
        <button onClick={exportCSV} className="btn-ghost !py-2 text-sm no-print"><Download size={15} /> Export CSV</button>
        <button onClick={exportSummary} className="btn-ghost !py-2 text-sm no-print"><Download size={15} /> Category CSV</button>
        <button onClick={() => window.print()} className="btn-primary !py-2 text-sm no-print"><Printer size={15} /> PDF / Print</button>
      </div>
      <div className="flex flex-wrap gap-2 no-print">{[['month','This month'],['last','Last month'],['3m','Last 3 months'],['year','This year'],['all','All time']].map(([v,l]) => <button key={v} onClick={() => setRange(v)} className={`chip ${range === v ? 'chip-on' : ''}`}>{l}</button>)}</div>
      {transactions.length === 0 ? <div className="card"><Empty title="Nothing to analyse yet" sub="Add a few transactions and this page becomes your money report card." /></div> : <>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">Income</p><p className="text-xl sm:text-2xl font-extrabold text-[#21C78A] mt-1">{fmt(data.incSum, sym)}</p></div>
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">Expenses</p><p className="text-xl sm:text-2xl font-extrabold mt-1">{fmt(data.expSum, sym)}</p></div>
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">Saved (income − expenses)</p><p className={`text-xl sm:text-2xl font-extrabold mt-1 ${data.saved >= 0 ? 'text-[#21C78A]' : 'text-[#FF8A94]'}`}>{fmt(data.saved, sym)}</p><p className="text-[11px] text-[var(--muted)] mt-1">Savings rate {Math.round(savingsRate)}%</p></div>
        <div className="card p-4 sm:p-5"><p className="text-xs text-[var(--muted)]">Avg per active day</p><p className="text-xl sm:text-2xl font-extrabold mt-1">{fmt(Math.round(data.avgDaily), sym)}</p><p className="text-[11px] text-[var(--muted)] mt-1">{data.exp.length} expense entries</p></div>
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3"><h3 className="font-bold mb-4">Income vs expenses — last 12 months</h3><Bars data={monthlySeries} sym={sym} /></div>
        <div className="card p-5 lg:col-span-2"><h3 className="font-bold mb-4">Category breakdown — {data.label}</h3><Donut data={data.cats} sym={sym} /></div>
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3"><h3 className="font-bold mb-1">Daily spending — last 30 days</h3><p className="text-xs text-[var(--muted)] mb-3">Spot the spikes before they become habits.</p><AreaChart points={last30} sym={sym} /></div>
        <div className="card p-5 lg:col-span-2"><h3 className="font-bold mb-1">Spending by weekday</h3><p className="text-xs text-[var(--muted)] mb-3">All-time totals per day of week</p><AreaChart points={weekday} sym={sym} color="#FF8A5B" height={130} />
          <div className="mt-4 pt-4 border-t border-[var(--border)]"><p className="text-xs text-[var(--muted)]">Month-to-month expense change</p><p className="font-extrabold text-lg">{expenseChange > 0 ? '+' : ''}{expenseChange.toFixed(1)}% <span className="text-sm font-medium text-[var(--muted)]">vs {compare[0].label}</span></p><p className="text-xs text-[var(--muted)] mt-1">{compare[0].label}: {fmt(compare[0].expense, sym)} → {compare[1].label}: {fmt(compare[1].expense, sym)}</p></div>
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5"><h3 className="font-bold flex items-center gap-2 mb-3"><Flame size={17} className="text-[#FF8A5B]" /> Highest spending days — {data.label}</h3>
          {data.topDays.slice(0,5).map((d, i) => <div key={d.date} className="flex items-center gap-3 py-2.5 border-b border-[var(--border)] last:border-0"><span className="w-7 h-7 rounded-lg bg-[#FF8A5B]/15 text-[#FF8A5B] text-xs font-extrabold flex items-center justify-center">{i+1}</span><span className="flex-1 text-sm">{niceDate(d.date)}</span><span className="font-extrabold">{fmt(d.amount, sym)}</span></div>)}
          {data.biggest && <p className="text-sm text-[var(--muted)] mt-3">Single biggest expense: <b className="text-[var(--text)]">{data.biggest.title}</b> — {fmt(data.biggest.amount, sym)} on {niceDate(data.biggest.txn_date)}.</p>}
        </div>
        <div className="card p-5"><h3 className="font-bold flex items-center gap-2 mb-3"><CalendarDays size={17} className="text-[#8165FF]" /> Category leaderboard</h3>
          <div className="space-y-3.5">{data.cats.slice(0,6).map(c => <div key={c.category}><div className="flex justify-between text-sm mb-1.5"><span className="font-medium">{c.category}</span><span className="text-[var(--muted)] text-xs">{fmt(c.amount, sym)} · {data.expSum ? Math.round(c.amount/data.expSum*100) : 0}%</span></div><Progress pct={data.expSum ? c.amount/data.expSum*100 : 0} /></div>)}</div>
        </div>
      </div></>}
    </div>
  );
}
