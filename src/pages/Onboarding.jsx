import { useState } from 'react';
import { Navigation, ArrowRight, ArrowLeft, Building2, Home, Building, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { todayStr, currentMonthKey } from '../lib/utils';

export default function Onboarding() {
  const { user } = useAuth(); const { refresh } = useData();
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: user?.user_metadata?.full_name || '', college: '', current_city: '', hometown: '', living: 'Hostel', monthly_allowance: '', other_income: '', starting_balance: '', savings_target: '', currency: '₹' });
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const finish = async () => {
    setBusy(true); setErr('');
    try {
      await api('/api/profile', { method: 'POST', body: JSON.stringify(f) });
      if (Number(f.starting_balance) > 0) await api('/api/transactions', { method: 'POST', body: JSON.stringify({ type: 'income', title: 'Opening balance', amount: Number(f.starting_balance), category: 'Opening Balance', txn_date: todayStr(), payment_method: 'Other' }) });
      // starter category budgets from allowance
      const a = Number(f.monthly_allowance) || 0; const mk = currentMonthKey();
      if (a > 0) {
        const split = [['Food', .25], ['Mess', .2], ['Transportation', .08], ['Shopping', .08], ['Education', .08], ['Entertainment', .05], ['Hostel/Rent', .15], ['Others', .11]];
        await Promise.all(split.map(([c, p]) => api('/api/budgets', { method: 'POST', body: JSON.stringify({ month: mk, category: c, amount: Math.round(a * p) }) })));
      }
      await refresh();
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  const canNext = step === 0 ? f.name.trim() : step === 1 ? true : Number(f.monthly_allowance) > 0;
  return (
    <div className="min-h-screen bg-[#0B0D12] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="flex items-center gap-2.5 mb-8"><span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#8165FF] to-[#5B8CFF] flex items-center justify-center"><Navigation size={20} /></span><span className="font-extrabold text-lg">Paisa<span className="text-[#8165FF]">Pilot</span></span></div>
        <div className="flex gap-2 mb-6">{[0,1,2].map(i => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-[#8165FF]' : 'bg-white/10'}`} />)}</div>
        <div className="rounded-3xl border border-white/10 bg-[#141821] p-6 sm:p-8">
          {step === 0 && <>
            <h2 className="text-2xl font-extrabold">Let's set up your money home</h2><p className="text-white/55 text-sm mt-2">Tell Pilot a little about you — everything stays private to your account.</p>
            <div className="space-y-4 mt-6">
              <div><label className="olbl">Your name *</label><input value={f.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Aarav Sharma" className="oinp" /></div>
              <div><label className="olbl">College / university</label><input value={f.college} onChange={e => set('college', e.target.value)} placeholder="e.g. VIT Vellore" className="oinp" /></div>
              <div className="grid grid-cols-2 gap-3"><div><label className="olbl">Current city</label><input value={f.current_city} onChange={e => set('current_city', e.target.value)} placeholder="Vellore" className="oinp" /></div><div><label className="olbl">Hometown</label><input value={f.hometown} onChange={e => set('hometown', e.target.value)} placeholder="Jaipur" className="oinp" /></div></div>
            </div></>}
          {step === 1 && <>
            <h2 className="text-2xl font-extrabold">Where do you live?</h2><p className="text-white/55 text-sm mt-2">This helps Pilot suggest sensible rent, mess and utility budgets.</p>
            <div className="grid grid-cols-3 gap-3 mt-6">
              {[{ v: 'Hostel', i: Building2 }, { v: 'PG', i: Home }, { v: 'Flat', i: Building }].map(o => (
                <button key={o.v} onClick={() => set('living', o.v)} className={`rounded-2xl border p-5 flex flex-col items-center gap-2 font-semibold transition ${f.living === o.v ? 'border-[#8165FF] bg-[#8165FF]/15 text-white' : 'border-white/10 bg-white/[0.03] text-white/60'}`}><o.i size={26} />{o.v}</button>
              ))}
            </div>
            <div className="mt-6"><label className="olbl">Other income sources (optional)</label><input value={f.other_income} onChange={e => set('other_income', e.target.value)} placeholder="e.g. Freelance design, internship stipend" className="oinp" /></div></>}
          {step === 2 && <>
            <h2 className="text-2xl font-extrabold">Your monthly money plan</h2><p className="text-white/55 text-sm mt-2">We'll create starter category budgets from your allowance — you can change them anytime.</p>
            <div className="space-y-4 mt-6">
              <div className="grid grid-cols-[1fr_110px] gap-3"><div><label className="olbl">Monthly allowance *</label><input type="number" min="0" value={f.monthly_allowance} onChange={e => set('monthly_allowance', e.target.value)} placeholder="12000" className="oinp" /></div><div><label className="olbl">Currency</label><select value={f.currency} onChange={e => set('currency', e.target.value)} className="oinp"><option value="₹">₹ INR</option><option value="$">$ USD</option><option value="€">€ EUR</option><option value="£">£ GBP</option></select></div></div>
              <div className="grid grid-cols-2 gap-3"><div><label className="olbl">Starting balance</label><input type="number" min="0" value={f.starting_balance} onChange={e => set('starting_balance', e.target.value)} placeholder="e.g. 2500" className="oinp" /></div><div><label className="olbl">Monthly savings target</label><input type="number" min="0" value={f.savings_target} onChange={e => set('savings_target', e.target.value)} placeholder="e.g. 2000" className="oinp" /></div></div>
            </div></>}
          {err && <p className="rounded-xl bg-[#FF5B6A]/10 border border-[#FF5B6A]/30 text-[#FF8A94] text-sm px-4 py-3 mt-5">{err}</p>}
          <div className="flex gap-3 mt-8">
            {step > 0 && <button onClick={() => setStep(step - 1)} className="px-5 py-3 rounded-xl border border-white/15 font-semibold flex items-center gap-2"><ArrowLeft size={16} /> Back</button>}
            {step < 2 ? <button disabled={!canNext} onClick={() => setStep(step + 1)} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#8165FF] to-[#6A4DFF] font-bold flex items-center justify-center gap-2 disabled:opacity-40">Continue <ArrowRight size={17} /></button>
            : <button disabled={!canNext || busy} onClick={finish} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#8165FF] to-[#6A4DFF] font-bold flex items-center justify-center gap-2 disabled:opacity-40">{busy && <Loader2 size={17} className="animate-spin" />} Launch my dashboard</button>}
          </div>
        </div>
      </div>
      <style>{`.olbl{display:block;font-size:13px;font-weight:500;margin-bottom:6px;color:rgba(255,255,255,.75)} .oinp{width:100%;border-radius:12px;background:#0B0D12;border:1px solid rgba(255,255,255,.1);padding:11px 14px;outline:none;color:#fff} .oinp:focus{border-color:#8165FF}`}</style>
    </div>
  );
}
