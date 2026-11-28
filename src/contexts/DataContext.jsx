import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
import { num, currentMonthKey, todayStr, addDaysStr, groupByCategory } from '../lib/utils';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [payments, setPayments] = useState([]);
  const [goals, setGoals] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notes, setNotes] = useState([]);
  const [prefs, setPrefs] = useState(null);
  const [theme, setThemeState] = useState(() => localStorage.getItem('pp-theme') || 'dark');
  const [txnModal, setTxnModal] = useState(null); // {type, presetDate, edit}
  const genRef = useRef('');

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      setError('');
      const [p, tx, bd, pay, gl, cat, nt, no, pr] = await Promise.all([
        api('/api/profile'), api('/api/transactions'), api('/api/budgets'), api('/api/payments'),
        api('/api/goals'), api('/api/categories'), api('/api/notifications'), api('/api/notes'), api('/api/preferences'),
      ]);
      setProfile(p); setTransactions(Array.isArray(tx) ? tx : []); setBudgets(bd || []); setPayments(pay || []);
      setGoals(gl || []); setCustomCategories(cat || []); setNotifications(nt || []); setNotes(no || []); setPrefs(pr);
      if (pr?.theme) { setThemeState(pr.theme); localStorage.setItem('pp-theme', pr.theme); }
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { if (user) { setLoading(true); refresh(); } else { setLoading(false); setProfile(null); setTransactions([]); } }, [user, refresh]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const setTheme = async (t) => {
    setThemeState(t); localStorage.setItem('pp-theme', t);
    try { const p = await api('/api/preferences', { method: 'POST', body: JSON.stringify({ ...(prefs || {}), theme: t }) }); setPrefs(p); } catch {}
  };

  // Auto-generate notifications from live data (deduped server-side by event_key)
  useEffect(() => {
    if (!user || loading || !profile) return;
    const stamp = `${user.id}-${transactions.length}-${budgets.length}-${payments.length}-${goals.map(g=>g.saved_amount).join(',')}`;
    if (genRef.current === stamp) return; genRef.current = stamp;
    const items = [];
    const mk = currentMonthKey(); const today = todayStr();
    const monthTx = transactions.filter(t => t.txn_date?.startsWith(mk) && t.type === 'expense');
    const byCat = groupByCategory(monthTx);
    if (prefs?.notif_budgets !== false) budgets.filter(b => b.month === mk).forEach(b => {
      const spent = byCat.find(c => c.category === b.category)?.amount || 0;
      const pct = num(b.amount) ? (spent / num(b.amount)) * 100 : 0;
      const th = pct >= 100 ? 100 : pct >= 90 ? 90 : pct >= 75 ? 75 : pct >= 50 ? 50 : 0;
      if (th) items.push({ event_key: `budget-${mk}-${b.category}-${th}`, type: th >= 90 ? 'alert' : 'budget', title: `${b.category} budget at ${Math.round(pct)}%`, message: `You've used ${Math.round(pct)}% of your ${b.category} budget for this month.` });
    });
    if (prefs?.notif_payments !== false) payments.filter(p => p.status === 'pending').forEach(p => {
      const days = Math.round((new Date(p.due_date) - new Date(today)) / 86400000);
      if (days < 0) items.push({ event_key: `overdue-${p.id}-${p.due_date}`, type: 'alert', title: `Overdue: ${p.title}`, message: `${p.title} was due on ${p.due_date} and is still unpaid.` });
      else if (days <= (p.reminder_days ?? 3)) items.push({ event_key: `pay-${p.id}-${p.due_date}`, type: 'payment', title: `Upcoming: ${p.title}`, message: `${p.title} is due ${days === 0 ? 'today' : `in ${days} day(s)`} (${p.due_date}).` });
    });
    if (prefs?.notif_savings !== false) goals.forEach(g => {
      const pct = num(g.target_amount) ? (num(g.saved_amount) / num(g.target_amount)) * 100 : 0;
      const ms = pct >= 100 ? 100 : pct >= 75 ? 75 : pct >= 50 ? 50 : pct >= 25 ? 25 : 0;
      if (ms) items.push({ event_key: `goal-${g.id}-${ms}`, type: 'savings', title: `${g.title}: ${ms}% saved`, message: `Great progress — you're ${ms}% of the way to "${g.title}".` });
    });
    if (prefs?.notif_unusual !== false && monthTx.length > 4) {
      const daily = {};
      monthTx.forEach(t => { daily[t.txn_date] = (daily[t.txn_date] || 0) + num(t.amount); });
      const vals = Object.values(daily); const avg = vals.reduce((a,b)=>a+b,0) / vals.length;
      Object.entries(daily).forEach(([date, amt]) => {
        if (amt > avg * 2.5 && amt >= 500) items.push({ event_key: `unusual-${date}`, type: 'alert', title: 'Unusual spending day', message: `You spent unusually high on ${date} — about ${(amt/avg).toFixed(1)}x your daily average.` });
      });
    }
    if (items.length) api('/api/notifications', { method: 'POST', body: JSON.stringify({ generate: true, items }) }).then(() => api('/api/notifications')).then(setNotifications).catch(() => {});
  }, [user, loading, profile, transactions, budgets, payments, goals, prefs]);

  const stats = useMemo(() => {
    const mk = currentMonthKey();
    const incomeAll = transactions.filter(t => t.type === 'income');
    const expenseAll = transactions.filter(t => t.type === 'expense');
    const totalIncome = incomeAll.reduce((a,t)=>a+num(t.amount),0);
    const totalExpense = expenseAll.reduce((a,t)=>a+num(t.amount),0);
    const goalSaved = goals.reduce((a,g)=>a+num(g.saved_amount),0);
    const balance = totalIncome - totalExpense;
    const mIncome = incomeAll.filter(t => t.txn_date?.startsWith(mk)).reduce((a,t)=>a+num(t.amount),0);
    const mExpenseTx = expenseAll.filter(t => t.txn_date?.startsWith(mk));
    const mExpense = mExpenseTx.reduce((a,t)=>a+num(t.amount),0);
    const daysElapsed = new Date().getDate();
    const avgDaily = daysElapsed ? mExpense / daysElapsed : 0;
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate();
    const daysLeft = Math.max(daysInMonth - daysElapsed, 0);
    const monthBudgets = budgets.filter(b => b.month === mk);
    const budgetTotal = monthBudgets.reduce((a,b)=>a+num(b.amount),0) || num(profile?.monthly_allowance);
    const remainingBudget = Math.max(budgetTotal - mExpense, 0);
    const safeToday = daysLeft + 1 > 0 ? Math.max((balance - num(profile?.savings_target)) / (daysLeft + 1), 0) : balance;
    return { balance, totalIncome, totalExpense, mIncome, mExpense, mExpenseTx, avgDaily, budgetTotal, remainingBudget, goalSaved, safeToday, daysLeft, daysInMonth, mk };
  }, [transactions, budgets, goals, profile]);

  const value = { loading, error, profile, setProfile, transactions, budgets, payments, goals, customCategories, notifications, setNotifications, notes, prefs, setPrefs, theme, setTheme, refresh, stats, txnModal, setTxnModal, openAdd: (type='expense', presetDate=null) => setTxnModal({ type, presetDate }), openEdit: (txn) => setTxnModal({ edit: txn }) };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
export const useData = () => useContext(DataContext);
