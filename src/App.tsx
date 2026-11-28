// @ts-nocheck
import { useState, useEffect } from 'react';
import { Loader2, Navigation } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { DataProvider, useData } from './contexts/DataContext.jsx';
import { handleGoogleRedirect } from './lib/googleAuth.js';
import Shell from './components/Shell.jsx';
import Login from './pages/Login.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Overview from './pages/Overview.jsx';
import Transactions from './pages/Transactions.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import Budgets from './pages/Budgets.jsx';
import IncomePage from './pages/IncomePage.jsx';
import Payments from './pages/Payments.jsx';
import Goals from './pages/Goals.jsx';
import Analytics from './pages/Analytics.jsx';
import PilotAI from './pages/PilotAI.jsx';
import Settings from './pages/Settings.jsx';

handleGoogleRedirect();

const VIEWS = ['overview','transactions','calendar','budgets','income','payments','goals','analytics','pilot','settings'];

function Splash() {
  return <div className="min-h-screen bg-[#0B0D12] flex flex-col items-center justify-center gap-4 text-white"><span className="w-14 h-14 rounded-3xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center shadow-2xl shadow-[#8165FF]/40"><Navigation size={28} /></span><p className="font-extrabold text-xl">Paisa<span className="text-[#8165FF]">Pilot</span></p><Loader2 className="animate-spin text-[#8165FF]" /></div>;
}

function Inner() {
  const { user, loading: authLoading } = useAuth();
  const data = useData();
  const [view, setViewState] = useState(() => { const h = window.location.hash.replace('#', ''); return VIEWS.includes(h) ? h : 'overview'; });
  const setView = (v) => { setViewState(v); window.location.hash = v; window.scrollTo({ top: 0 }); };
  useEffect(() => { const fn = () => { const h = window.location.hash.replace('#', ''); if (VIEWS.includes(h)) setViewState(h); }; window.addEventListener('hashchange', fn); return () => window.removeEventListener('hashchange', fn); }, []);
  if (authLoading) return <Splash />;
  if (!user) return <Login />;
  if (data.loading) return <Splash />;
  if (data.error && !data.profile) return <div className="min-h-screen bg-[#0B0D12] text-white flex items-center justify-center p-6"><div className="max-w-md text-center"><p className="font-bold text-lg">We couldn't load your data</p><p className="text-white/60 text-sm mt-2">{data.error}. The database may be waking up — please retry in a moment.</p><button onClick={() => data.refresh()} className="mt-5 px-5 py-2.5 rounded-xl bg-[#8165FF] font-bold">Retry</button></div></div>;
  if (!data.profile?.onboarded) return <Onboarding />;
  return (
    <Shell view={view} setView={setView}>
      {view === 'overview' && <Overview setView={setView} />}
      {view === 'transactions' && <Transactions />}
      {view === 'calendar' && <CalendarPage />}
      {view === 'budgets' && <Budgets />}
      {view === 'income' && <IncomePage />}
      {view === 'payments' && <Payments />}
      {view === 'goals' && <Goals />}
      {view === 'analytics' && <Analytics />}
      {view === 'pilot' && <PilotAI />}
      {view === 'settings' && <Settings />}
    </Shell>
  );
}

export default function App() {
  return <AuthProvider><DataProvider><Inner /></DataProvider></AuthProvider>;
}
