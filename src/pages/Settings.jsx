import { useState, useEffect } from 'react';
import { LogOut, Download, Trash2, Plus, Sun, Moon, Save } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { api } from '../lib/api';
import { downloadCSV } from '../lib/utils';

function Toggle({ label, desc, value, onChange }) {
  return <div className="flex items-center gap-3 py-3 border-b border-[var(--border)] last:border-0"><span className="flex-1"><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-[var(--muted)]">{desc}</span></span><button onClick={() => onChange(!value)} className={`w-11 h-6 rounded-full transition relative ${value ? 'bg-[#8165FF]' : 'bg-[var(--border)]'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${value ? 'left-[22px]' : 'left-0.5'}`} /></button></div>;
}

export default function Settings() {
  const { user } = useAuth();
  const { profile, prefs, setPrefs, theme, setTheme, refresh, transactions, customCategories } = useData();
  const [f, setF] = useState(null); const [saved, setSaved] = useState(''); const [newCat, setNewCat] = useState('');
  useEffect(() => { if (profile) setF({ ...profile }); }, [profile]);
  if (!f) return null;
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const saveProfile = async (e) => { e.preventDefault(); await api('/api/profile', { method: 'PUT', body: JSON.stringify(f) }); setSaved('Profile saved.'); setTimeout(() => setSaved(''), 2500); refresh(); };
  const savePref = async (patch) => { const next = { ...(prefs || {}), theme, ...patch }; const p = await api('/api/preferences', { method: 'POST', body: JSON.stringify(next) }); setPrefs(p); };
  const addCat = async () => { if (!newCat.trim()) return; await api('/api/categories', { method: 'POST', body: JSON.stringify({ name: newCat.trim() }) }); setNewCat(''); refresh(); };
  return (
    <div className="space-y-5 max-w-3xl">
      <div><h1 className="text-2xl font-extrabold tracking-tight">Settings</h1><p className="text-sm text-[var(--muted)]">Profile, preferences and your data — all saved to your account.</p></div>
      <form onSubmit={saveProfile} className="card p-5 sm:p-6 space-y-4">
        <h3 className="font-bold">Profile</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="lbl">Name</label><input value={f.name || ''} onChange={e => set('name', e.target.value)} className="inp" /></div>
          <div><label className="lbl">College</label><input value={f.college || ''} onChange={e => set('college', e.target.value)} className="inp" /></div>
          <div><label className="lbl">Current city</label><input value={f.current_city || ''} onChange={e => set('current_city', e.target.value)} className="inp" /></div>
          <div><label className="lbl">Hometown</label><input value={f.hometown || ''} onChange={e => set('hometown', e.target.value)} className="inp" /></div>
          <div><label className="lbl">Living arrangement</label><select value={f.living || 'Hostel'} onChange={e => set('living', e.target.value)} className="inp"><option>Hostel</option><option>PG</option><option>Flat</option></select></div>
          <div><label className="lbl">Currency</label><select value={f.currency || '₹'} onChange={e => set('currency', e.target.value)} className="inp"><option value="₹">₹ Indian Rupee</option><option value="$">$ US Dollar</option><option value="€">€ Euro</option><option value="£">£ Pound</option></select></div>
          <div><label className="lbl">Monthly allowance</label><input type="number" min="0" value={f.monthly_allowance ?? ''} onChange={e => set('monthly_allowance', e.target.value)} className="inp" /></div>
          <div><label className="lbl">Monthly savings target</label><input type="number" min="0" value={f.savings_target ?? ''} onChange={e => set('savings_target', e.target.value)} className="inp" /></div>
          <div className="sm:col-span-2"><label className="lbl">Other income sources</label><input value={f.other_income || ''} onChange={e => set('other_income', e.target.value)} className="inp" placeholder="e.g. Internship stipend, freelancing" /></div>
        </div>
        <p className="text-xs text-[var(--muted)]">Signed in as {user?.email}</p>
        {saved && <p className="rounded-xl bg-[#21C78A]/10 border border-[#21C78A]/30 text-[#21C78A] text-sm px-4 py-2.5">{saved}</p>}
        <button className="btn-primary !py-2.5"><Save size={16} /> Save profile</button>
      </form>
      <div className="card p-5 sm:p-6">
        <h3 className="font-bold mb-1">Appearance</h3>
        <div className="flex gap-2 mt-3">
          <button onClick={() => setTheme('dark')} className={`flex-1 py-3 rounded-2xl border font-semibold flex items-center justify-center gap-2 ${theme === 'dark' ? 'border-[#8165FF] bg-[#8165FF]/15' : 'border-[var(--border)] text-[var(--muted)]'}`}><Moon size={17} /> Dark</button>
          <button onClick={() => setTheme('light')} className={`flex-1 py-3 rounded-2xl border font-semibold flex items-center justify-center gap-2 ${theme === 'light' ? 'border-[#8165FF] bg-[#8165FF]/15' : 'border-[var(--border)] text-[var(--muted)]'}`}><Sun size={17} /> Light</button>
        </div>
      </div>
      <div className="card p-5 sm:p-6">
        <h3 className="font-bold">Notification preferences</h3>
        <Toggle label="Budget alerts" desc="At 50%, 75%, 90% and 100% of a category budget" value={prefs?.notif_budgets !== false} onChange={v => savePref({ notif_budgets: v })} />
        <Toggle label="Payment reminders" desc="Upcoming and overdue payments" value={prefs?.notif_payments !== false} onChange={v => savePref({ notif_payments: v })} />
        <Toggle label="Savings milestones" desc="When a goal crosses 25%, 50%, 75% or 100%" value={prefs?.notif_savings !== false} onChange={v => savePref({ notif_savings: v })} />
        <Toggle label="Unusual spending" desc="Days far above your normal average" value={prefs?.notif_unusual !== false} onChange={v => savePref({ notif_unusual: v })} />
        <Toggle label="Monthly summaries" desc="End-of-month money recap notifications" value={prefs?.notif_summary !== false} onChange={v => savePref({ notif_summary: v })} />
      </div>
      <div className="card p-5 sm:p-6">
        <h3 className="font-bold">Custom categories</h3>
        <p className="text-xs text-[var(--muted)] mt-1">On top of the 15 built-in categories (Food, Mess, Groceries, Transport, Shopping, Education, Hostel/Rent, Utilities, Recharge, Entertainment, Medical, Personal Care, Travel, Subscriptions, Others).</p>
        <div className="flex flex-wrap gap-2 mt-4">{customCategories.map(c => <span key={c.id} className="chip">{c.name}<button onClick={async () => { await api('/api/categories', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); refresh(); }} className="ml-1 text-[#FF8A94]"><Trash2 size={12} /></button></span>)}{customCategories.length === 0 && <span className="text-sm text-[var(--muted)]">None yet — add your first below, e.g. "Gym" or "Books".</span>}</div>
        <div className="flex gap-2 mt-4"><input value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCat()} placeholder="New category name" className="inp flex-1" /><button onClick={addCat} className="btn-primary !py-2 text-sm"><Plus size={15} /> Add</button></div>
      </div>
      <div className="card p-5 sm:p-6 space-y-3">
        <h3 className="font-bold">Your data</h3>
        <p className="text-sm text-[var(--muted)]">You have {transactions.length} transactions stored permanently in your account database. They stay available across devices and sessions.</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => downloadCSV('paisapilot-all-data.csv', [['Date','Title','Category','Type','Amount','Payment','Notes'], ...transactions.map(t => [t.txn_date, t.title, t.category, t.type, t.amount, t.payment_method, t.description])])} className="btn-ghost !py-2 text-sm"><Download size={15} /> Export all data (CSV)</button>
          <button onClick={() => supabase.auth.signOut()} className="btn-danger !py-2 text-sm"><LogOut size={15} /> Sign out</button>
        </div>
      </div>
    </div>
  );
}
