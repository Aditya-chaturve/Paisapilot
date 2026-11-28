import { Wallet, TrendingUp, TrendingDown, PiggyBank, Gauge, CalendarClock, ArrowRight, ShieldCheck, Flame } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, groupByCategory, monthKeyOf, monthLabel, dstr, todayStr, addDaysStr } from '../lib/utils';
import { Donut, Bars, AreaChart, Progress, TxnRow, Empty } from '../components/ui';

export default function Overview({ setView }) {
  const { profile, transactions, budgets, payments, stats, openEdit, openAdd } = useData();
  const sym = profile?.currency || '₹';
  const name = (profile?.name || 'there').split(' ')[0];
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const catData = groupByCategory(stats.mExpenseTx);
  // last 6 months income vs expense
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; months.push({ key: k, label: d.toLocaleDateString('en-IN', { month: 'short' }), income: 0, expense: 0 }); }
  transactions.forEach(t => { const m = months.find(x => x.key === monthKeyOf(t.txn_date)); if (m) m[t.type === 'income' ? 'income' : 'expense'] += num(t.amount); });
  // last 7 days spending
  const week = [];
  for (let i = 6; i >= 0; i--) { const ds = addDaysStr(todayStr(), -i); week.push({ label: new Date(ds + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short' }), value: transactions.filter(t => t.type === 'expense' && t.txn_date === ds).reduce((a,t)=>a+num(t.amount),0) }); }
  // monthly trend: cumulative expense per day this month
  const trend = []; let cum = 0;
  for (let d = 1; d <= new Date().getDate(); d++) { const ds = `${stats.mk}-${String(d).padStart(2,'0')}`; cum += transactions.filter(t => t.type==='expense' && t.txn_date === ds).reduce((a,t)=>a+num(t.amount),0); trend.push({ label: String(d), value: cum }); }
  const upcoming = payments.filter(p => p.status === 'pending').slice(0, 4);
  const budgetPct = stats.budgetTotal ? (stats.mExpense / stats.budgetTotal) * 100 : 0;
  const runway = stats.avgDaily > 0 ? Math.floor(stats.balance / stats.avgDaily) : null;
  const cards = [
    { i: Wallet, l: 'Available balance', v: fmt(stats.balance, sym), s: `All-time in ${fmt(stats.totalIncome, sym)} · out ${fmt(stats.totalExpense, sym)}`, c: '#8165FF' },
    { i: TrendingUp, l: 'Income this month', v: fmt(stats.mIncome, sym), s: monthLabel(stats.mk), c: '#21C78A' },
    { i: TrendingDown, l: 'Spent this month', v: fmt(stats.mExpense, sym), s: `${Math.round(budgetPct)}% of budget used`, c: '#FF8A5B' },
    { i: PiggyBank, l: 'In savings goals', v: fmt(stats.goalSaved, sym), s: `Target ${fmt(profile?.savings_target, sym)}/mo`, c: '#4EA8FF' },
  ];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{greet}, {name} </h1>
        <p className="text-[var(--muted)] text-sm mt-1">{new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}{profile?.college ? ` · ${profile.college}` : ''}{profile?.current_city ? ` · ${profile.current_city}` : ''}</p>
      </div>
      {/* Safe to spend hero */}
      <div className="relative overflow-hidden rounded-3xl border border-[#8165FF]/30 bg-gradient-to-br from-[#8165FF]/25 via-[var(--card)] to-[#21C78A]/10 p-5 sm:p-6">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#8165FF]/20 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex-1">
            <p className="text-sm text-[var(--muted)] flex items-center gap-1.5"><ShieldCheck size={15} className="text-[#21C78A]" /> How much can I safely spend today?</p>
            <p className="text-4xl sm:text-5xl font-extrabold mt-1.5">{fmt(Math.floor(stats.safeToday), sym)}</p>
            <p className="text-sm text-[var(--muted)] mt-2 max-w-xl">Based on your balance of {fmt(stats.balance, sym)}, keeping your {fmt(profile?.savings_target, sym)} savings target aside, spread over the remaining {stats.daysLeft + 1} days of {monthLabel(stats.mk)}. {runway !== null ? `At your current pace (${fmt(Math.round(stats.avgDaily), sym)}/day) your balance lasts ~${runway} days.` : ''}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Avg daily spend</p><p className="font-extrabold text-lg">{fmt(Math.round(stats.avgDaily), sym)}</p></div>
            <div className="stat-mini"><p className="text-[11px] text-[var(--muted)]">Budget left</p><p className="font-extrabold text-lg">{fmt(stats.remainingBudget, sym)}</p></div>
            <div className="col-span-2"><Progress pct={budgetPct} /><p className="text-[11px] text-[var(--muted)] mt-1.5">{fmt(stats.mExpense, sym)} of {fmt(stats.budgetTotal, sym)} budget · {Math.round(budgetPct)}%</p></div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map(c => <div key={c.l} className="card p-4 sm:p-5"><span className="cat-ico" style={{ background: c.c + '20', color: c.c }}><c.i size={18} /></span><p className="text-xs text-[var(--muted)] mt-3">{c.l}</p><p className="text-xl sm:text-2xl font-extrabold mt-0.5">{c.v}</p><p className="text-[11px] text-[var(--muted)] mt-1 truncate">{c.s}</p></div>)}
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3"><div className="flex items-center justify-between mb-4"><h3 className="font-bold">Income vs expenses</h3><span className="text-xs text-[var(--muted)]">Last 6 months</span></div><Bars data={months} sym={sym} /></div>
        <div className="card p-5 lg:col-span-2"><h3 className="font-bold mb-4">Where did my money go?</h3><Donut data={catData} sym={sym} /></div>
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-2"><h3 className="font-bold mb-1">This week's spending</h3><p className="text-xs text-[var(--muted)] mb-3">Last 7 days, day by day</p><AreaChart points={week} sym={sym} /></div>
        <div className="card p-5 lg:col-span-3"><h3 className="font-bold mb-1">{monthLabel(stats.mk)} spending trend</h3><p className="text-xs text-[var(--muted)] mb-3">Cumulative expenses this month</p><AreaChart points={trend.length ? trend : [{ label: '1', value: 0 }]} sym={sym} color="#21C78A" /></div>
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3"><h3 className="font-bold flex items-center gap-2"><Gauge size={17} className="text-[#8165FF]" /> Budget utilization</h3><button onClick={() => setView('budgets')} className="link-btn">Manage <ArrowRight size={13} /></button></div>
          {budgets.filter(b => b.month === stats.mk).length === 0 && <Empty title="No budgets yet" sub="Set category budgets to track utilization here." action={<button onClick={() => setView('budgets')} className="btn-primary mt-3 !py-2 text-sm">Create budgets</button>} />}
          <div className="space-y-4">{budgets.filter(b => b.month === stats.mk).slice(0, 6).map(b => { const spent = catData.find(c => c.category === b.category)?.amount || 0; const pct = num(b.amount) ? spent / num(b.amount) * 100 : 0; return <div key={b.id}><div className="flex justify-between text-sm mb-1.5"><span className="font-medium">{b.category}</span><span className="text-[var(--muted)] text-xs">{fmt(spent, sym)} / {fmt(b.amount, sym)} · {Math.round(pct)}%</span></div><Progress pct={pct} /></div>; })}</div>
          <div className="mt-5 pt-4 border-t border-[var(--border)]">
            <h4 className="font-bold text-sm flex items-center gap-2 mb-2"><CalendarClock size={16} className="text-[#FFC24B]" /> Upcoming payments</h4>
            {upcoming.length === 0 && <p className="text-sm text-[var(--muted)]">Nothing due. Add rent, recharge or subscriptions in Payments.</p>}
            {upcoming.map(p => <button key={p.id} onClick={() => setView('payments')} className="w-full flex justify-between py-2 text-sm hover:bg-[var(--hover)] rounded-lg px-2 text-left"><span>{p.title}<span className="block text-xs text-[var(--muted)]">Due {p.due_date}{p.due_date < todayStr() ? ' · Overdue' : ''}</span></span><span className="font-bold">{fmt(p.amount, sym)}</span></button>)}
          </div>
        </div>
        <div className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-2"><h3 className="font-bold">Recent transactions</h3><button onClick={() => setView('transactions')} className="link-btn">View all <ArrowRight size={13} /></button></div>
          {transactions.length === 0 ? <Empty title="No transactions yet" sub="Your money story starts with the first entry." action={<button onClick={() => openAdd('expense')} className="btn-primary mt-3 !py-2 text-sm">Add your first expense</button>} />
          : <div className="divide-y divide-[var(--border)]">{transactions.slice(0, 8).map(t => <TxnRow key={t.id} t={t} sym={sym} onClick={() => openEdit(t)} />)}</div>}
        </div>
      </div>
    </div>
  );
}
