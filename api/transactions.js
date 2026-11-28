import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('transactions').select('*')
        .eq('user_id', user.id)
        .order('txn_date', { ascending: false }).order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.title || !b.amount) return res.status(400).json({ error: 'Title and amount are required' });
      const row = {
        user_id: user.id, type: b.type === 'income' ? 'income' : 'expense',
        amount: Number(b.amount), title: String(b.title).trim(),
        category: b.category || 'Others', txn_date: b.txn_date, txn_time: b.txn_time || '',
        payment_method: b.payment_method || 'UPI', description: b.description || '',
        is_recurring: !!b.is_recurring, receipt_url: b.receipt_url || '',
      };
      const { data, error } = await supabase.from('transactions').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const b = req.body || {};
      if (!b.id) return res.status(400).json({ error: 'id required' });
      const row = {
        type: b.type === 'income' ? 'income' : 'expense', amount: Number(b.amount),
        title: String(b.title || '').trim(), category: b.category || 'Others',
        txn_date: b.txn_date, txn_time: b.txn_time || '', payment_method: b.payment_method || 'UPI',
        description: b.description || '', is_recurring: !!b.is_recurring, receipt_url: b.receipt_url || '',
      };
      const { data, error } = await supabase.from('transactions').update(row).eq('id', b.id).eq('user_id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      const { error } = await supabase.from('transactions').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
