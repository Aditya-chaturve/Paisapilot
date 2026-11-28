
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

const VIEWS = [
  'overview', 'transactions', 'calendar', 'budgets',
  'income', 'payments', 'goals', 'analytics', 'pilot', 'settings'
];

function Splash() {
  return (
    <div className="min-h-screen bg-[#0B0D12] flex flex-col items-center justify-center gap-4 text-white">
      <span className="w-14 h-14 rounded-3xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center shadow-2xl shadow-[#8165FF]/40">
        <Navigation size={28} />
      </span>
      <p className="font-extrabold text-xl">
        Paisa<span className="text-[#8165FF]">Pilot</span>
      </p>
      <Loader2 className="animate-spin text-[#8165FF]" />
    </div>
  );
}

// PROJECT TEAM SECTION
function ProjectTeam() {
  const contributors = [
    {
      name: 'Krishna Mangal',
      id: '26U020092',
      initials: 'KM'
    },
    {
      name: 'Ishan Johari',
      id: '26U020036',
      initials: 'IJ'
    }
  ];

  return (
    <footer className="mt-10 mb-6 px-4 sm:px-6">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#171525] via-[#11131D] to-[#10141D]">

        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#A99AFF]">
              PaisaPilot · Project Team
            </p>

            <h2 className="mt-1 text-lg font-extrabold tracking-tight text-white">
              Built together, smarter with every rupee.
            </h2>

            <p className="mt-1 text-sm text-white/45">
              Meet the project contributors
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            {contributors.map((person) => (
              <div
                key={person.id}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] text-xs font-black text-white shadow-lg shadow-[#8165FF]/20">
                  {person.initials}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {person.name}
                  </p>

                  <p className="mt-0.5 text-xs text-white/45">
                    Scholar ID: {person.id}
                  </p>
                </div>
              </div>
            ))}

          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-[#8165FF]/40 to-transparent" />

        <p className="px-5 py-3 text-center text-[11px] text-white/35">
          PaisaPilot — Smart Student Expense Manager
        </p>

      </div>
    </footer>
  );
}

function Inner() {
  const { user, loading: authLoading } = useAuth();
  const data = useData();

  const [view, setViewState] = useState(() => {
    const h = window.location.hash.replace('#', '');
    return VIEWS.includes(h) ? h : 'overview';
  });

  const setView = (v) => {
    setViewState(v);
    window.location.hash = v;
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const fn = () => {
      const h = window.location.hash.replace('#', '');
      if (VIEWS.includes(h)) setViewState(h);
    };

    window.addEventListener('hashchange', fn);

    return () => window.removeEventListener('hashchange', fn);
  }, []);

  if (authLoading) return <Splash />;
  if (!user) return <Login />;
  if (data.loading) return <Splash />;

  if (data.error && !data.profile) {
    return (
      <div className="min-h-screen bg-[#0B0D12] text-white flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <p className="font-bold text-lg">
            We couldn't load your data
          </p>

          <p className="text-white/60 text-sm mt-2">
            {data.error}. The database may be waking up — please retry in a moment.
          </p>

          <button
            onClick={() => data.refresh()}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#8165FF] font-bold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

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

      {/* Project contributors */}
      <ProjectTeam />

    </Shell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Inner />
      </DataProvider>
    </AuthProvider>
  );
}
