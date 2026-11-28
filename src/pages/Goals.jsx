import { useState } from 'react';
import { Plus, Trash2, Pencil, Target, Laptop, Smartphone, Plane, ShieldCheck, GraduationCap, Gift } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { fmt, num, niceDate, todayStr } from '../lib/utils';
import { Modal, Empty, Progress } from '../components/ui';
import { api } from '../lib/api';

const ICONS = { Target, Laptop, Smartphone, Plane, ShieldCheck, GraduationCap, Gift };
const PRESETS = [{ t: 'Emergency fund', icon: 'ShieldCheck' }, { t: 'New laptop', icon: 'Laptop' }, { t: 'Smartphone', icon: 'Smartphone' }, { t: 'College trip', icon: 'Plane' }, { t: 'Course / certification', icon: 'GraduationCap' }];

export default function Goals() {
  const { profile, goals, refresh } = useData();
  const sym = profile?.currency || '₹';
  const [modal, setModal] = useState(null); const [fund, setFund] = useState(null);
  const totalSaved = goals.reduce((a,g)=>a+num(g.saved_amount),0); const totalTarget = goals.reduce((a,g)=>a+num(g.target_amount),0);
  const save = async (e) => { e.preventDefault(); if (modal.id) await api('/api/goals', { method: 'PUT', body: JSON.stringify(modal) }); else await api('/api/goals', { method: 'POST', body: JSON.stringify(modal) }); setModal(null); refresh(); };
  const addFunds = async (e) => { e.preventDefault(); const amt = Number(fund.amount); if (!amt) return; await api('/api/goals', { method: 'PUT', body: JSON.stringify({ id: fund.goal.id, saved_amount: num(fund.goal.saved_amount) + amt }) }); setFund(null); refresh(); };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Savings Goals</h1><p className="text-sm text-[var(--muted)]">{fmt(totalSaved, sym)} saved toward {fmt(totalTarget, sym)} of dreams.</p></div>
        <div className="flex-1" /><button onClick={() => setModal({ title: '', target_amount: '', saved_amount: '', deadline: '', icon: 'Target' })} className="btn-primary !py-2 text-sm"><Plus size={15} /> New goal</button>
      </div>
      {goals.length === 0 ? <div className="card p-5"><Empty title="No savings goals yet" sub="Pick a dream below or create your own — small weekly amounts add up fast." />
        <div className="flex flex-wrap gap-2 justify-center pb-4">{PRESETS.map(p => <button key={p.t} onClick={() => setModal({ title: p.t, target_amount: '', saved_amount: '', deadline: '', icon: p.icon })} className="chip">{p.t}</button>)}</div></div>
      : <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{goals.map(g => { const Icon = ICONS[g.icon] || Target; const pct = num(g.target_amount) ? num(g.saved_amount) / num(g.target_amount) * 100 : 0; const days = g.deadline ? Math.round((new Date(g.deadline) - new Date(todayStr())) / 86400000) : null; const perWeek = days && days > 0 ? Math.max(num(g.target_amount) - num(g.saved_amount), 0) / (days / 7) : null; return (
        <div key={g.id} className="card p-5">
          <div className="flex items-center gap-3"><span className="cat-ico !w-11 !h-11" style={{ background: '#21C78A20', color: '#21C78A' }}><Icon size={21} /></span><p className="font-bold flex-1 truncate">{g.title}</p>
            <button onClick={() => setModal({ ...g, target_amount: String(g.target_amount), saved_amount: String(g.saved_amount) })} className="icon-btn"><Pencil size={14} /></button>
            <button onClick={async () => { if (confirm('Delete this goal?')) { await api('/api/goals', { method: 'DELETE', body: JSON.stringify({ id: g.id }) }); refresh(); } }} className="icon-btn"><Trash2 size={14} /></button></div>
          <div className="flex items-end gap-4 mt-4">
            <svg width="76" height="76" viewBox="0 0 80 80" className="-rotate-90 shrink-0"><circle cx="40" cy="40" r="33" fill="none" stroke="var(--border)" strokeWidth="9" /><circle cx="40" cy="40" r="33" fill="none" stroke={pct >= 100 ? '#21C78A' : '#8165FF'} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${Math.min(pct,100)/100 * 2*Math.PI*33} ${2*Math.PI*33}`} /><text x="40" y="45" textAnchor="middle" className="fill-[var(--text)]" fontSize="15" fontWeight="800" transform="rotate(90 40 40)">{Math.round(pct)}%</text></svg>
            <div><p className="text-2xl font-extrabold">{fmt(g.saved_amount, sym)}</p><p className="text-sm text-[var(--muted)]">of {fmt(g.target_amount, sym)}</p>{g.deadline && <p className="text-xs mt-1 text-[var(--muted)]">By {niceDate(g.deadline)}{days !== null && (days < 0 ? ' · deadline passed' : ` · ${days} days left`)}</p>}</div>
          </div>
          <div className="mt-3"><Progress pct={pct} color="#21C78A" /></div>
          {pct >= 100 ? <p className="mt-3 text-sm font-bold text-[#21C78A]">Goal reached — congratulations!</p> : perWeek ? <p className="mt-3 text-xs text-[var(--muted)]">Save about <b className="text-[var(--text)]">{fmt(Math.ceil(perWeek), sym)}/week</b> to hit this on time.</p> : null}
          <button onClick={() => setFund({ goal: g, amount: '' })} className="btn-primary w-full mt-4 !py-2.5 text-sm" style={{ background: 'linear-gradient(135deg,#21C78A,#159E6C)' }}><Plus size={15} /> Add money</button>
        </div> ); })}</div>}
      {modal && <Modal title={modal.id ? 'Edit goal' : 'New savings goal'} onClose={() => setModal(null)}><form onSubmit={save} className="space-y-4">
        <div><label className="lbl">Goal name *</label><input required value={modal.title} onChange={e => setModal({ ...modal, title: e.target.value })} placeholder="e.g. New laptop" className="inp" /></div>
        <div><label className="lbl">Icon</label><div className="flex gap-2">{Object.keys(ICONS).map(k => { const I = ICONS[k]; return <button type="button" key={k} onClick={() => setModal({ ...modal, icon: k })} className={`p-2.5 rounded-xl border ${modal.icon === k ? 'border-[#8165FF] bg-[#8165FF]/15 text-[#8165FF]' : 'border-[var(--border)] text-[var(--muted)]'}`}><I size={18} /></button>; })}</div></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="lbl">Target ({sym})</label><input required type="number" min="0" value={modal.target_amount} onChange={e => setModal({ ...modal, target_amount: e.target.value })} className="inp" /></div><div><label className="lbl">Already saved ({sym})</label><input type="number" min="0" value={modal.saved_amount} onChange={e => setModal({ ...modal, saved_amount: e.target.value })} className="inp" /></div></div>
        <div><label className="lbl">Deadline (optional)</label><input type="date" value={modal.deadline || ''} onChange={e => setModal({ ...modal, deadline: e.target.value })} className="inp" /></div>
        <div className="flex gap-2"><button type="button" onClick={() => setModal(null)} className="btn-ghost flex-1">Cancel</button><button className="btn-primary flex-1">Save goal</button></div></form></Modal>}
      {fund && <Modal title={`Add money — ${fund.goal.title}`} onClose={() => setFund(null)}><form onSubmit={addFunds} className="space-y-4">
        <div className="flex items-center gap-2 rounded-2xl bg-[var(--input)] border border-[var(--border)] px-4 py-3"><span className="text-2xl font-bold text-[var(--muted)]">{sym}</span><input autoFocus type="number" min="0" value={fund.amount} onChange={e => setFund({ ...fund, amount: e.target.value })} placeholder="0" className="flex-1 bg-transparent outline-none text-3xl font-extrabold" /></div>
        <div className="flex gap-2">{[100, 250, 500, 1000].map(v => <button type="button" key={v} onClick={() => setFund({ ...fund, amount: String(v) })} className="chip flex-1">+{fmt(v, sym)}</button>)}</div>
        <p className="text-xs text-[var(--muted)]">Currently saved: {fmt(fund.goal.saved_amount, sym)} of {fmt(fund.goal.target_amount, sym)}.</p>
        <div className="flex gap-2"><button type="button" onClick={() => setFund(null)} className="btn-ghost flex-1">Cancel</button><button className="btn-primary flex-1">Add to goal</button></div></form></Modal>}
    </div>
  );
}
