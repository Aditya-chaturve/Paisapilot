import { useState, useRef, useEffect, useMemo } from 'react';
import { Sparkles, Send, User, TrendingUp, ShieldCheck, CalendarClock, Flame } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, groupByCategory, currentMonthKey, monthLabel, niceDate, todayStr, addDaysStr, EXPENSE_CATEGORIES } from '../lib/utils';

const MONTH_NAMES = ['january','february','march','april','may','june','july','august','september','october','november','december'];
function monthKeyFromName(name, q) { const idx = MONTH_NAMES.indexOf(name); if (idx < 0) return null; const now = new Date(); let year = now.getFullYear(); if (idx > now.getMonth()) year -= 1; const yr = q.match(/20\d\d/); if (yr) year = Number(yr[0]); return `${year}-${String(idx+1).padStart(2,'0')}`; }
const sumList = (l) => l.reduce((a,t)=>a+num(t.amount),0);
const lineList = (list, sym) => list.slice(0, 12).map(t => `• ${t.title} — ${fmt(t.amount, sym)} (${t.category}, ${niceDate(t.txn_date)})`).join('\n');

function answer(qRaw, ctx) {
  const { transactions, budgets, payments, goals, profile, stats, sym } = ctx;
  const q = qRaw.toLowerCase();
  const mk = currentMonthKey(); const today = todayStr(); const yesterday = addDaysStr(today, -1);
  const exp = transactions.filter(t => t.type === 'expense'); const inc = transactions.filter(t => t.type === 'income');
  const mentionedMonths = MONTH_NAMES.filter(m => q.includes(m)).map(m => ({ name: m, key: monthKeyFromName(m, q) }));
  // compare two months
  if ((q.includes('compare') || q.includes(' vs ') || q.includes(' versus ')) && mentionedMonths.length >= 1) {
    const a = mentionedMonths[0]; const b = mentionedMonths[1] || { name: 'this month', key: mk };
    const ea = sumList(exp.filter(t => (t.txn_date||'').startsWith(a.key))); const eb = sumList(exp.filter(t => (t.txn_date||'').startsWith(b.key)));
    const ia = sumList(inc.filter(t => (t.txn_date||'').startsWith(a.key))); const ib = sumList(inc.filter(t => (t.txn_date||'').startsWith(b.key)));
    const diff = eb - ea; const pct = ea ? (diff / ea * 100).toFixed(1) : '—';
    const ca = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(a.key)))[0]; const cb = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(b.key)))[0];
    return `From your actual records:\n\n${monthLabel(a.key)}: spent ${fmt(ea, sym)}, received ${fmt(ia, sym)}${ca ? `, top category ${ca.category} (${fmt(ca.amount, sym)})` : ''}.\n${monthLabel(b.key)}: spent ${fmt(eb, sym)}, received ${fmt(ib, sym)}${cb ? `, top category ${cb.category} (${fmt(cb.amount, sym)})` : ''}.\n\nThat's ${diff >= 0 ? fmt(diff, sym) + ' more' : fmt(-diff, sym) + ' less'} spent in ${monthLabel(b.key)} (${pct}% change).`;
  }
  // specific month
  if (mentionedMonths.length >= 1) {
    const { key } = mentionedMonths[0];
    const e = exp.filter(t => (t.txn_date||'').startsWith(key)); const i2 = inc.filter(t => (t.txn_date||'').startsWith(key));
    const cats = groupByCategory(e).slice(0,4).map(c => `${c.category} ${fmt(c.amount, sym)}`).join(', ');
    return `In ${monthLabel(key)} you spent ${fmt(sumList(e), sym)} across ${e.length} expenses and received ${fmt(sumList(i2), sym)}.${cats ? `\nTop categories: ${cats}.` : ''} Net for the month: ${fmt(sumList(i2) - sumList(e), sym)}.`;
  }
  if (q.includes('yesterday')) {
    const list = transactions.filter(t => t.txn_date === yesterday);
    if (!list.length) return `You had no transactions recorded yesterday (${niceDate(yesterday)}).`;
    return `Yesterday (${niceDate(yesterday)}) — total spent ${fmt(sumList(list.filter(t=>t.type==='expense')), sym)}, received ${fmt(sumList(list.filter(t=>t.type==='income')), sym)}:\n${lineList(list, sym)}`;
  }
  if (q.includes('today')) {
    const list = transactions.filter(t => t.txn_date === today);
    const spent = sumList(list.filter(t=>t.type==='expense'));
    return `Today you've spent ${fmt(spent, sym)}${list.length ? `:\n${lineList(list, sym)}` : ''}.\n\nYour safe-to-spend guide for today is about ${fmt(Math.floor(stats.safeToday), sym)} (estimate: balance minus savings target, spread over the rest of the month). That leaves roughly ${fmt(Math.max(Math.floor(stats.safeToday) - spent, 0), sym)} more today.`;
  }
  const above = q.match(/(?:above|over|more than|greater than|>)\s*(?:₹|rs\.?|inr)?\s*(\d+)/);
  if (above) {
    const amt = Number(above[1]); const list = transactions.filter(t => num(t.amount) > amt).sort((a,b)=>num(b.amount)-num(a.amount));
    if (!list.length) return `You have no transactions above ${fmt(amt, sym)}.`;
    return `You have ${list.length} transaction(s) above ${fmt(amt, sym)} (total ${fmt(sumList(list), sym)}):\n${lineList(list, sym)}`;
  }
  // category question
  const catMatch = [...EXPENSE_CATEGORIES].find(c => q.includes(c.toLowerCase())) || (q.includes('food') ? 'Food' : q.includes('transport') ? 'Transportation' : q.includes('rent') || q.includes('hostel') ? 'Hostel/Rent' : null);
  if (catMatch) {
    const scope = q.includes('last month') ? (() => { const [y,m] = mk.split('-').map(Number); const d = new Date(y, m-2, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; })() : mk;
    const list = exp.filter(t => t.category === catMatch && (t.txn_date||'').startsWith(scope));
    const b = budgets.find(x => x.month === scope && x.category === catMatch);
    return `You've spent ${fmt(sumList(list), sym)} on ${catMatch} in ${monthLabel(scope)} (${list.length} entries)${b ? `. That's ${Math.round(sumList(list)/num(b.amount)*100)}% of your ${fmt(b.amount, sym)} ${catMatch} budget — ${fmt(Math.max(num(b.amount)-sumList(list),0), sym)} remaining` : ''}.${list.length ? `\n\nRecent ones:\n${lineList(list.slice(0,6), sym)}` : ''}`;
  }
  if (q.includes('biggest') || q.includes('largest') || q.includes('top category') || q.includes('most on')) {
    const cats = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(mk)));
    if (!cats.length) return 'You have no expenses recorded this month yet, so there is no biggest category.';
    return `Your biggest expense category in ${monthLabel(mk)} is ${cats[0].category} at ${fmt(cats[0].amount, sym)} (${Math.round(cats[0].amount/sumList(exp.filter(t=>(t.txn_date||'').startsWith(mk)))*100)}% of this month's spending).\n\nTop categories:\n${cats.slice(0,5).map((c,i)=>`${i+1}. ${c.category} — ${fmt(c.amount, sym)}`).join('\n')}`;
  }
  if (q.includes('home') || q.includes('parents') || q.includes('allowance received') || q.includes('received from')) {
    const list = inc.filter(t => t.category === 'Parental Allowance');
    const thisM = list.filter(t => (t.txn_date||'').startsWith(mk));
    return `From home (Parental Allowance), you've received ${fmt(sumList(thisM), sym)} in ${monthLabel(mk)} and ${fmt(sumList(list), sym)} all-time across ${list.length} transfer(s).${list.length ? `\n\nMost recent:\n${lineList(list.slice(0,5), sym)}` : ''}`;
  }
  if (q.includes('income') || q.includes('earned') || q.includes('received') || q.includes('salary') || q.includes('stipend')) {
    const thisM = inc.filter(t => (t.txn_date||'').startsWith(mk));
    const sources = groupByCategory(inc).map(c => `${c.category} ${fmt(c.amount, sym)}`).join(', ');
    return `Your income in ${monthLabel(mk)} is ${fmt(sumList(thisM), sym)}. All-time you've recorded ${fmt(sumList(inc), sym)}.\nSources: ${sources || 'none yet'}.`;
  }
  if (q.includes('balance') || q.includes('how much do i have') || q.includes('left')) {
    return `Your available balance is ${fmt(stats.balance, sym)} (all-time income ${fmt(stats.totalIncome, sym)} minus expenses ${fmt(stats.totalExpense, sym)}).\nThis month: received ${fmt(stats.mIncome, sym)}, spent ${fmt(stats.mExpense, sym)}, budget remaining ${fmt(stats.remainingBudget, sym)}.`;
  }
  if (q.includes('last') && (q.includes('will') || q.includes('run out') || q.includes('survive') || q.includes('enough'))) {
    const days = stats.avgDaily > 0 ? Math.floor(stats.balance / stats.avgDaily) : null;
    return days !== null ? `Estimate (not recorded data): at your current average of ${fmt(Math.round(stats.avgDaily), sym)}/day, your balance of ${fmt(stats.balance, sym)} lasts about ${days} days — until roughly ${niceDate(addDaysStr(today, days))}. Your month has ${stats.daysLeft} days left after today, so ${days >= stats.daysLeft ? 'you should make it to your next allowance. Keep daily spending under ' + fmt(Math.floor(stats.safeToday), sym) + ' to stay comfortable.' : 'it may run short — try keeping daily spending under ' + fmt(Math.floor(stats.safeToday), sym) + '.'}` : 'I need a few days of spending records before I can estimate your runway.';
  }
  if (q.includes('upcoming') || q.includes('due') || q.includes('bills') || q.includes('payment')) {
    const list = payments.filter(p => p.status === 'pending');
    if (!list.length) return 'You have no upcoming payments scheduled. Add rent, bills or subscriptions in the Payments page and I will track them here.';
    return `You have ${list.length} upcoming payment(s) totalling ${fmt(sumList(list), sym)}:\n${list.slice(0,8).map(p => `• ${p.title} — ${fmt(p.amount, sym)}, due ${niceDate(p.due_date)}${p.due_date < today ? ' (OVERDUE)' : ''}`).join('\n')}`;
  }
  if (q.includes('saving') || q.includes('goal')) {
    if (!goals.length) return `You haven't created a savings goal yet. Your monthly savings target is ${fmt(profile?.savings_target, sym)}. Create a goal (laptop, trip, emergency fund) in Savings Goals and I'll track progress.`;
    return `You're saving toward ${goals.length} goal(s):\n${goals.map(g => `• ${g.title}: ${fmt(g.saved_amount, sym)} of ${fmt(g.target_amount, sym)} (${Math.round(num(g.target_amount)?num(g.saved_amount)/num(g.target_amount)*100:0)}%)${g.deadline ? `, by ${niceDate(g.deadline)}` : ''}`).join('\n')}\nTotal saved: ${fmt(stats.goalSaved, sym)}.`;
  }
  if (q.includes('budget')) {
    const mb = budgets.filter(b => b.month === mk);
    if (!mb.length) return `You have no category budgets set for ${monthLabel(mk)}. Set them in the Budgets page and I'll watch utilization for you.`;
    const byCat = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(mk)));
    return `Your ${monthLabel(mk)} budgets:\n${mb.map(b => { const s = byCat.find(c=>c.category===b.category)?.amount || 0; return `• ${b.category}: ${fmt(s, sym)} of ${fmt(b.amount, sym)} (${Math.round(num(b.amount)?s/num(b.amount)*100:0)}%)`; }).join('\n')}\n\nOverall you've used ${fmt(stats.mExpense, sym)} of ${fmt(stats.budgetTotal, sym)}.`;
  }
  if (q.includes('week')) {
    const from = addDaysStr(today, -6); const list = exp.filter(t => t.txn_date >= from && t.txn_date <= today);
    const cats = groupByCategory(list).slice(0,3).map(c => `${c.category} ${fmt(c.amount, sym)}`).join(', ');
    return `In the last 7 days you spent ${fmt(sumList(list), sym)} across ${list.length} expenses (about ${fmt(Math.round(sumList(list)/7), sym)}/day).${cats ? ` Mostly on: ${cats}.` : ''}`;
  }
  if (q.includes('tip') || q.includes('advice') || q.includes('improve') || q.includes('reduce') || q.includes('cut') || q.includes('save more')) {
    const cats = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(mk)));
    const top = cats[0];
    return `Based on your actual ${monthLabel(mk)} records${top ? `, ${top.category} is your largest category at ${fmt(top.amount, sym)}` : ''}:\n• Trimming your top category by just 10% would free about ${top ? fmt(Math.round(top.amount*0.1), sym) : '—'} this month (estimate).\n• Your average daily spend is ${fmt(Math.round(stats.avgDaily), sym)}; staying under ${fmt(Math.floor(stats.safeToday), sym)}/day keeps you safe until your next allowance.\n• ${stats.mIncome ? `You've kept ${fmt(stats.mIncome - stats.mExpense, sym)} of this month's income so far — move your ${fmt(profile?.savings_target, sym)} savings target into a goal right after allowance day so it doesn't leak into daily spending.` : 'Record your allowance as income so I can measure your savings rate.'}`;
  }
  if (q.includes('summary') || q.includes('overview') || q.includes('this month') || q.includes('spent')) {
    const cats = groupByCategory(exp.filter(t => (t.txn_date||'').startsWith(mk))).slice(0,4);
    return `Your ${monthLabel(mk)} summary (actual records):\n• Balance: ${fmt(stats.balance, sym)}\n• Income this month: ${fmt(stats.mIncome, sym)}\n• Spent this month: ${fmt(stats.mExpense, sym)} (avg ${fmt(Math.round(stats.avgDaily), sym)}/day)\n• Budget remaining: ${fmt(stats.remainingBudget, sym)} of ${fmt(stats.budgetTotal, sym)}\n• Safe to spend today (estimate): ${fmt(Math.floor(stats.safeToday), sym)}${cats.length ? `\n• Top categories: ${cats.map(c=>`${c.category} ${fmt(c.amount, sym)}`).join(', ')}` : ''}`;
  }
  if (q.includes('hi') || q.includes('hello') || q.includes('hey')) return `Hey ${(profile?.name||'').split(' ')[0] || 'there'}! I'm Pilot AI. Ask me things like "How much did I spend on food this month?", "Show yesterday's expenses", "Compare my September and October spending" or "Will my balance last until my next allowance?" — I answer only from your real saved records.`;
  return `I answer from your actual saved records — I never invent transactions. I found ${transactions.length} transactions in your account. Try asking:\n• "How much did I spend on food this month?"\n• "Show yesterday's expenses"\n• "Compare my September and October spending"\n• "Show all transactions above ₹500"\n• "How much did I receive from home?"\n• "Will my balance last until my next allowance?"`;
}

const SUGGESTIONS = ['How much did I spend on food this month?', "Show yesterday's expenses", 'Compare my September and October spending', 'What is my biggest expense category?', 'How much money did I receive from home?', 'Show all transactions above ₹500', 'Will my balance last until my next allowance?', 'Give me budget improvement tips'];

export default function PilotAI() {
  const data = useData();
  const sym = data.profile?.currency || '₹';
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(''); const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { if (!messages.length && data.profile) setMessages([{ role: 'ai', text: `Hi ${(data.profile.name || '').split(' ')[0] || 'there'}! I'm Pilot AI, connected to your real PaisaPilot records.\n\nQuick snapshot: balance ${fmt(data.stats.balance, sym)}, spent ${fmt(data.stats.mExpense, sym)} this month, safe-to-spend today about ${fmt(Math.floor(data.stats.safeToday), sym)} (estimate).\n\nAsk me anything about your money.` }]); }, [data.profile]);
  const send = (text) => {
    const q = (text || input).trim(); if (!q) return;
    setInput('');
    const reply = answer(q, { ...data, sym });
    setMessages(m => [...m, { role: 'user', text: q }, { role: 'ai', text: reply }]);
  };
  const insights = useMemo(() => {
    const { transactions, payments, stats } = data; const mk = currentMonthKey();
    const exp = transactions.filter(t => t.type==='expense' && (t.txn_date||'').startsWith(mk));
    const daily = {}; exp.forEach(t => { daily[t.txn_date] = (daily[t.txn_date]||0) + num(t.amount); });
    const vals = Object.values(daily); const avg = vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : 0;
    const unusual = Object.entries(daily).filter(([,v]) => avg && v > avg*2.5 && v >= 500).sort((a,b)=>b[1]-a[1])[0];
    const top = groupByCategory(exp)[0];
    const nextPay = payments.filter(p => p.status==='pending')[0];
    const runway = stats.avgDaily > 0 ? Math.floor(stats.balance / stats.avgDaily) : null;
    return [
      top && { i: TrendingUp, t: 'Top category', s: `${top.category} — ${fmt(top.amount, sym)} this month (${stats.mExpense ? Math.round(top.amount/stats.mExpense*100) : 0}% of spending).` },
      unusual && { i: Flame, t: 'Unusual day detected', s: `${niceDate(unusual[0])}: ${fmt(unusual[1], sym)} spent — about ${(unusual[1]/avg).toFixed(1)}x your daily average.` },
      runway !== null && { i: ShieldCheck, t: 'Balance runway (estimate)', s: `At ${fmt(Math.round(stats.avgDaily), sym)}/day, your ${fmt(stats.balance, sym)} lasts ~${runway} days. This is a projection, not recorded data.` },
      nextPay && { i: CalendarClock, t: 'Next payment due', s: `${nextPay.title} — ${fmt(nextPay.amount, sym)} on ${niceDate(nextPay.due_date)}.` },
    ].filter(Boolean);
  }, [data, sym]);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2"><Sparkles className="text-[#8165FF]" /> Pilot AI</h1><p className="text-sm text-[var(--muted)]">Your personal financial assistant. Answers come only from your saved records — estimates are always labeled.</p></div>
      <div className="grid lg:grid-cols-5 gap-4 items-start">
        <div className="card lg:col-span-3 flex flex-col overflow-hidden">
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto" style={{ maxHeight: '58vh', minHeight: 380 }}>
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${m.role === 'ai' ? 'bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] text-white' : 'bg-[var(--input)] border border-[var(--border)] text-[var(--muted)]'}`}>{m.role === 'ai' ? <Sparkles size={15} /> : <User size={15} />}</span>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${m.role === 'user' ? 'bg-[#8165FF] text-white rounded-tr-md' : 'bg-[var(--input)] border border-[var(--border)] rounded-tl-md'}`}>{m.text}</div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="border-t border-[var(--border)] p-3">
            <div className="flex flex-wrap gap-1.5 mb-3 max-h-20 overflow-y-auto">{SUGGESTIONS.map(s => <button key={s} onClick={() => send(s)} className="chip !text-[11px]">{s}</button>)}</div>
            <form onSubmit={e => { e.preventDefault(); send(); }} className="flex gap-2"><input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask Pilot about your money…" className="inp flex-1" /><button className="btn-primary !px-4"><Send size={17} /></button></form>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-3">
          <h3 className="font-bold">Intelligent insights</h3>
          {insights.length === 0 && <div className="card p-4 text-sm text-[var(--muted)]">Add a few transactions and Pilot will surface spending patterns, unusual days and runway estimates here.</div>}
          {insights.map((x, i) => <div key={i} className="card p-4 flex gap-3"><span className="cat-ico shrink-0" style={{ background: '#8165FF20', color: '#8165FF' }}><x.i size={18} /></span><span><span className="block font-bold text-sm">{x.t}</span><span className="block text-sm text-[var(--muted)] mt-0.5">{x.s}</span></span></div>)}
          <div className="card p-4 text-xs text-[var(--muted)] leading-relaxed"><b className="text-[var(--text)]">How Pilot stays truthful:</b> every figure is calculated from the transactions, budgets, payments and goals saved in your account. Projections (like balance runway) are explicitly marked as estimates. If there's no data, Pilot says so instead of guessing.</div>
        </div>
      </div>
    </div>
  );
}
