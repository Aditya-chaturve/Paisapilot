import { useState, useEffect } from 'react';
import { Trash2, Paperclip, Loader2 } from 'lucide-react';
import { Modal } from './ui';
import { useData } from '../contexts/DataContext';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, todayStr } from '../lib/utils';
import { api } from '../lib/api';

export default function TransactionModal() {
  const { txnModal, setTxnModal, refresh, customCategories } = useData();
  const edit = txnModal?.edit;
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false); const [err, setErr] = useState(''); const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (!txnModal) return;
    if (edit) setForm({ ...edit, amount: String(edit.amount) });
    else setForm({ type: txnModal.type || 'expense', amount: '', title: '', category: txnModal.type === 'income' ? 'Parental Allowance' : 'Food', txn_date: txnModal.presetDate || todayStr(), txn_time: new Date().toTimeString().slice(0,5), payment_method: 'UPI', description: '', is_recurring: false, receipt_url: '' });
    setErr('');
  }, [txnModal]);
  if (!txnModal || !form) return null;
  const cats = form.type === 'income' ? INCOME_CATEGORIES : [...EXPENSE_CATEGORIES, ...customCategories.map(c => c.name).filter(n => !EXPENSE_CATEGORIES.includes(n))];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const close = () => setTxnModal(null);
  const onReceipt = (file) => {
    if (!file) return; setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try { const r = await api('/api/upload', { method: 'POST', body: JSON.stringify({ fileName: file.name, fileBase64: reader.result.split(',')[1], contentType: file.type }) }); set('receipt_url', r.url); }
      catch (e) { setErr('Receipt upload failed: ' + e.message); } finally { setUploading(false); }
    };
    reader.readAsDataURL(file);
  };
  const save = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setErr('Please add a title.');
    if (!Number(form.amount) || Number(form.amount) <= 0) return setErr('Enter a valid amount greater than 0.');
    if (!form.txn_date) return setErr('Pick a date.');
    setSaving(true); setErr('');
    try {
      if (edit) await api('/api/transactions', { method: 'PUT', body: JSON.stringify(form) });
      else await api('/api/transactions', { method: 'POST', body: JSON.stringify(form) });
      await refresh(); close();
    } catch (e2) { setErr(e2.message); } finally { setSaving(false); }
  };
  const remove = async () => {
    if (!confirm('Delete this transaction permanently?')) return;
    setSaving(true);
    try { await api('/api/transactions', { method: 'DELETE', body: JSON.stringify({ id: edit.id }) }); await refresh(); close(); } catch (e) { setErr(e.message); setSaving(false); }
  };
  return (
    <Modal title={edit ? 'Edit transaction' : form.type === 'income' ? 'Add income' : 'Add expense'} onClose={close}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--input)] border border-[var(--border)]">
          {['expense','income'].map(t => <button type="button" key={t} onClick={() => { set('type', t); set('category', t === 'income' ? 'Parental Allowance' : 'Food'); }} className={`py-2 rounded-xl text-sm font-semibold capitalize transition ${form.type === t ? (t === 'income' ? 'bg-[#21C78A] text-white' : 'bg-[#8165FF] text-white') : 'text-[var(--muted)]'}`}>{t}</button>)}
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-[var(--input)] border border-[var(--border)] px-4 py-3">
          <span className="text-2xl font-bold text-[var(--muted)]">₹</span>
          <input autoFocus type="number" min="0" step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="0" className="flex-1 bg-transparent outline-none text-3xl font-extrabold" />
        </div>
        <div><label className="lbl">Title *</label><input value={form.title} onChange={e => set('title', e.target.value)} placeholder={form.type === 'income' ? 'e.g. Monthly allowance from home' : 'e.g. Lunch at canteen'} className="inp" /></div>
        <div>
          <label className="lbl">Category</label>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {cats.map(c => <button type="button" key={c} onClick={() => set('category', c)} className={`chip ${form.category === c ? 'chip-on' : ''}`}>{c}</button>)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="lbl">Date</label><input type="date" value={form.txn_date} onChange={e => set('txn_date', e.target.value)} className="inp" /></div>
          <div><label className="lbl">Time</label><input type="time" value={form.txn_time || ''} onChange={e => set('txn_time', e.target.value)} className="inp" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="lbl">Payment method</label><select value={form.payment_method} onChange={e => set('payment_method', e.target.value)} className="inp">{PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}</select></div>
          <div><label className="lbl">Receipt (optional)</label>
            <label className="inp flex items-center gap-2 cursor-pointer text-sm text-[var(--muted)]">{uploading ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}{form.receipt_url ? 'Receipt attached ✓' : 'Attach image'}<input type="file" accept="image/*" className="hidden" onChange={e => onReceipt(e.target.files[0])} /></label>
          </div>
        </div>
        <div><label className="lbl">Notes / description</label><textarea rows={2} value={form.description || ''} onChange={e => set('description', e.target.value)} placeholder="Anything worth remembering…" className="inp" /></div>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer"><input type="checkbox" checked={!!form.is_recurring} onChange={e => set('is_recurring', e.target.checked)} className="w-4 h-4 accent-[#8165FF]" /> This is a recurring transaction</label>
        {form.receipt_url && <a href={form.receipt_url} target="_blank" rel="noreferrer" className="block text-sm text-[#8165FF] font-medium">View attached receipt →</a>}
        {err && <p className="err-box">{err}</p>}
        <div className="flex gap-2 pt-1">
          {edit && <button type="button" onClick={remove} className="btn-danger"><Trash2 size={16} /> Delete</button>}
          <button type="button" onClick={close} className="btn-ghost flex-1">Cancel</button>
          <button disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : edit ? 'Save changes' : 'Add ' + form.type}</button>
        </div>
      </form>
    </Modal>
  );
}
