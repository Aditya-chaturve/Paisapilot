import { useState } from 'react';
import { Navigation, Wallet, CalendarDays, Sparkles, ShieldCheck, Eye, EyeOff, Loader2 } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false); const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!email.includes('@')) return setErr('Enter a valid email address.');
    if (password.length < 6) return setErr('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) setMsg('Account created. Check your email to confirm, then sign in — or try signing in directly.');
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setMsg('Password reset link sent. Check your inbox.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  const demo = async () => { setEmail('demo@paisapilot.in'); setPassword('password123'); setBusy(true); setErr(''); const { error } = await supabase.auth.signInWithPassword({ email: 'demo@paisapilot.in', password: 'password123' }); if (error) setErr(error.message); setBusy(false); };
  return (
    <div className="min-h-screen bg-[#0B0D12] text-white grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-[#8165FF]/25 blur-[120px]" /><div className="absolute bottom-0 right-0 w-[380px] h-[380px] rounded-full bg-[#21C78A]/15 blur-[110px]" />
        <div className="relative flex items-center gap-2.5"><span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center"><Navigation size={20} /></span><span className="font-extrabold text-lg">Paisa<span className="text-[#8165FF]">Pilot</span></span></div>
        <div className="relative max-w-lg">
          <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight">Know where every rupee goes.<span className="text-[#8165FF]"> Before it's gone.</span></h1>
          <p className="text-white/60 mt-4 text-lg">The finance copilot built for students in hostels, PGs and flats — track expenses, plan budgets, and always know how much you can safely spend today.</p>
          <div className="grid grid-cols-3 gap-3 mt-8">
            {[{ i: Wallet, t: 'Smart budgets', s: 'Category-wise limits with live alerts' }, { i: CalendarDays, t: 'Money calendar', s: 'See spending day by day' }, { i: Sparkles, t: 'Pilot AI', s: 'Ask anything about your money' }].map(f => (
              <div key={f.t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><f.i size={20} className="text-[#A893FF]" /><p className="font-bold text-sm mt-2">{f.t}</p><p className="text-xs text-white/50 mt-1">{f.s}</p></div>
            ))}
          </div>
          <div className="mt-8 rounded-3xl border border-white/10 bg-[#141821] p-5">
            <p className="text-xs text-white/50">Safe to spend today</p><p className="text-3xl font-extrabold mt-1">₹342</p>
            <div className="h-2 rounded-full bg-white/10 mt-3 overflow-hidden"><div className="h-full w-[62%] rounded-full bg-gradient-to-r from-[#8165FF] to-[#21C78A]" /></div>
            <p className="text-xs text-white/50 mt-2">On track — your balance lasts until your next allowance on 1 Dec.</p>
          </div>
        </div>
        <div className="relative space-y-3">
          <p className="text-xs text-white/40 flex items-center gap-1.5">
            <ShieldCheck size={14} />
            Your records are private, encrypted in transit and stored securely per account.
          </p>

          <div className="border-t border-white/10 pt-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35 font-semibold mb-2">
              Project team
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="rounded-xl border border-[#8165FF]/25 bg-[#8165FF]/[0.08] px-3 py-2">
                <p className="text-xs font-semibold text-white">Krishna Mangal</p>
                <p className="text-[10px] text-white/45 mt-0.5">26U020092</p>
              </div>
              <div className="rounded-xl border border-[#8165FF]/25 bg-[#8165FF]/[0.08] px-3 py-2">
                <p className="text-xs font-semibold text-white">Ishan Johari</p>
                <p className="text-[10px] text-white/45 mt-0.5">26U020036</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8"><span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center"><Navigation size={18} /></span><span className="font-extrabold">Paisa<span className="text-[#8165FF]">Pilot</span></span></div>
          <h2 className="text-3xl font-extrabold tracking-tight">{mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset password' : 'Welcome back'}</h2>
          <p className="text-white/55 mt-2 text-sm">{mode === 'signup' ? 'Start tracking in under a minute.' : mode === 'forgot' ? 'We will email you a secure reset link.' : 'Sign in to pick up right where you left off.'}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <div><label className="block text-sm font-medium mb-1.5 text-white/80">Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@college.edu" className="w-full rounded-xl bg-[#141821] border border-white/10 px-4 py-3 outline-none focus:border-[#8165FF]" /></div>
            {mode !== 'forgot' && <div><label className="block text-sm font-medium mb-1.5 text-white/80">Password</label><div className="relative"><input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full rounded-xl bg-[#141821] border border-white/10 px-4 py-3 outline-none focus:border-[#8165FF] pr-11" /><button type="button" onClick={() => setShowPw(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>}
            {err && <p className="rounded-xl bg-[#FF5B6A]/10 border border-[#FF5B6A]/30 text-[#FF8A94] text-sm px-4 py-3">{err}</p>}
            {msg && <p className="rounded-xl bg-[#21C78A]/10 border border-[#21C78A]/30 text-[#4ADE80] text-sm px-4 py-3">{msg}</p>}
            <button disabled={busy} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#8165FF] to-[#6A4DFF] font-bold hover:opacity-90 transition flex items-center justify-center gap-2">{busy && <Loader2 size={17} className="animate-spin" />}{mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
          </form>
          <div className="flex items-center gap-3 my-5"><span className="flex-1 h-px bg-white/10" /><span className="text-xs text-white/40">or</span><span className="flex-1 h-px bg-white/10" /></div>
          <button onClick={() => signInWithGoogle('PaisaPilot')} className="w-full py-3 rounded-xl bg-white text-[#111] font-semibold flex items-center justify-center gap-2.5 hover:bg-white/90 transition"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>Continue with Google</button>
          <button onClick={demo} disabled={busy} className="w-full mt-3 py-3 rounded-xl border border-[#8165FF]/40 text-[#A893FF] font-semibold hover:bg-[#8165FF]/10 transition">Try the live demo — demo@paisapilot.in</button>
          <div className="flex items-center justify-between mt-6 text-sm">
            {mode !== 'signup' ? <button onClick={() => setMode('signup')} className="text-[#A893FF] font-medium">New here? Create account</button> : <button onClick={() => setMode('login')} className="text-[#A893FF] font-medium">Already have an account? Sign in</button>}
            {mode === 'login' && <button onClick={() => setMode('forgot')} className="text-white/50">Forgot password?</button>}
            {mode === 'forgot' && <button onClick={() => setMode('login')} className="text-white/50">Back to sign in</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
