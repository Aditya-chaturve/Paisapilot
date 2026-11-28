import { useState } from 'react';
import { LayoutDashboard, ArrowLeftRight, CalendarDays, PieChart, Wallet, BellRing, Target, BarChart3, Sparkles, Settings, Plus, Bell, Sun, Moon, LogOut, Navigation, CheckCheck, Trash2, X } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { api } from '../lib/api';
import TransactionModal from './TransactionModal';

export const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'income', label: 'Income', icon: Wallet },
  { id: 'payments', label: 'Payments', icon: BellRing },
  { id: 'goals', label: 'Savings Goals', icon: Target },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'pilot', label: 'Pilot AI', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];
const MOBILE_NAV = ['overview','transactions','calendar','budgets','pilot'];

export default function Shell({ view, setView, children }) {
  const { user } = useAuth();
  const { profile, theme, setTheme, openAdd, notifications, setNotifications, payments } = useData();
  const [showNotifs, setShowNotifs] = useState(false);
  const unread = notifications.filter(n => !n.is_read).length;
  const pendingPayments = payments.filter(p => p.status === 'pending').length;
  const name = profile?.name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';
  const initials = name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase();
  const markAll = async () => { await api('/api/notifications', { method: 'PUT', body: JSON.stringify({ all: true }) }); setNotifications(ns => ns.map(n => ({ ...n, is_read: true }))); };
  const delNotif = async (id) => { await api('/api/notifications', { method: 'DELETE', body: JSON.stringify({ id }) }); setNotifications(ns => ns.filter(n => n.id !== id)); };
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[260px] flex-col border-r border-[var(--border)] bg-[var(--card)]/60 backdrop-blur z-40 px-4 py-5">
        <div className="flex items-center gap-2.5 px-2">
          <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center text-white shadow-lg shadow-[#8165FF]/30"><Navigation size={20} /></span>
          <div><p className="font-extrabold text-[17px] leading-none tracking-tight">Paisa<span className="text-[#8165FF]">Pilot</span></p><p className="text-[11px] text-[var(--muted)] mt-1">Student money, on autopilot</p></div>
        </div>
        <button onClick={() => openAdd('expense')} className="btn-primary w-full mt-6 !py-3"><Plus size={18} /> Quick add expense</button>
        <nav className="mt-6 space-y-1 flex-1 overflow-y-auto">
          {NAV.map(n => (
            <button key={n.id} onClick={() => setView(n.id)} className={`nav-item ${view === n.id ? 'nav-on' : ''}`}>
              <n.icon size={19} /><span className="flex-1 text-left">{n.label}</span>
              {n.id === 'payments' && pendingPayments > 0 && <span className="badge">{pendingPayments}</span>}
              {n.id === 'pilot' && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#8165FF]/20 text-[#A893FF]">AI</span>}
            </button>
          ))}
        </nav>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--input)] p-3 flex items-center gap-3">
          <span className="avatar">{initials}</span>
          <span className="flex-1 min-w-0"><span className="block text-sm font-semibold truncate">{name}</span><span className="block text-[11px] text-[var(--muted)] truncate">{user?.email}</span></span>
          <button title="Sign out" onClick={() => supabase.auth.signOut()} className="icon-btn"><LogOut size={17} /></button>
        </div>
      </aside>

      {/* Topbar */}
      <header className="lg:ml-[260px] sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <div className="lg:hidden flex items-center gap-2"><span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center text-white"><Navigation size={16} /></span><span className="font-extrabold">Paisa<span className="text-[#8165FF]">Pilot</span></span></div>
          <p className="hidden lg:block font-bold text-[17px]">{NAV.find(n => n.id === view)?.label}</p>
          <div className="flex-1" />
          <button onClick={() => openAdd('income')} className="hidden sm:flex btn-ghost !py-2 text-sm"><Plus size={16} /> Income</button>
          <button onClick={() => openAdd('expense')} className="btn-primary !py-2 text-sm"><Plus size={16} /> Add expense</button>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="icon-btn" title="Toggle theme">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          <div className="relative">
            <button onClick={() => setShowNotifs(s => !s)} className="icon-btn relative" title="Notifications"><Bell size={18} />{unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-0.5 rounded-full bg-[#FF5B6A] text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>}</button>
            {showNotifs && (
              <div className="absolute right-0 top-12 w-[92vw] max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl overflow-hidden modal-in z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]"><p className="font-bold text-sm">Notifications</p><span className="flex gap-1"><button onClick={markAll} className="icon-btn" title="Mark all read"><CheckCheck size={16} /></button><button onClick={() => setShowNotifs(false)} className="icon-btn"><X size={16} /></button></span></div>
                <div className="max-h-[60vh] overflow-y-auto">
                  {notifications.length === 0 && <p className="p-5 text-sm text-[var(--muted)] text-center">All clear. Budget alerts, payment reminders and savings milestones will appear here.</p>}
                  {notifications.map(n => (
                    <div key={n.id} className={`px-4 py-3 border-b border-[var(--border)] flex gap-2 ${n.is_read ? 'opacity-60' : ''}`}>
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.type === 'alert' ? 'bg-[#FF5B6A]' : n.type === 'savings' ? 'bg-[#21C78A]' : 'bg-[#8165FF]'}`} />
                      <span className="flex-1"><span className="block text-sm font-semibold">{n.title}</span><span className="block text-xs text-[var(--muted)] mt-0.5">{n.message}</span><span className="block text-[11px] text-[var(--muted)] mt-1">{new Date(n.created_at).toLocaleString('en-IN', { day:'numeric', month:'short', hour:'numeric', minute:'2-digit' })}</span></span>
                      <button onClick={() => delNotif(n.id)} className="icon-btn shrink-0"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button onClick={() => setView('settings')} className="avatar" title="Profile & settings">{initials}</button>
        </div>
      </header>

      <main className="lg:ml-[260px] pb-24 lg:pb-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 page-in" key={view}>{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur">
        <div className="grid grid-cols-5 px-1 py-1.5">
          {MOBILE_NAV.map(id => { const n = NAV.find(x => x.id === id); return (
            <button key={id} onClick={() => setView(id)} className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium ${view === id ? 'text-[#8165FF]' : 'text-[var(--muted)]'}`}><n.icon size={20} />{n.label.split(' ')[0]}</button>
          ); })}
        </div>
        <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV.filter(n => !MOBILE_NAV.includes(n.id)).map(n => <button key={n.id} onClick={() => setView(n.id)} className={`chip whitespace-nowrap ${view === n.id ? 'chip-on' : ''}`}>{n.label}</button>)}
        </div>
      </nav>
      <TransactionModal />
    </div>
  );
}
