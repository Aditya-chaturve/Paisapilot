import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('payments').select('*').eq('user_id', user.id).order('due_date', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.title || !b.due_date) return res.status(400).json({ error: 'Title and due date required' });
      const row = { user_id: user.id, title: String(b.title).trim(), amount: Number(b.amount) || 0, due_date: b.due_date, frequency: b.frequency || 'Monthly', category: b.category || 'Utilities', status: 'pending', reminder_days: Number(b.reminder_days) || 3 };
      const { data, error } = await supabase.from('payments').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const b = req.body || {};
      if (!b.id) return res.status(400).json({ error: 'id required' });
      const row = {};
      if (b.title !== undefined) row.title = b.title;
      if (b.amount !== undefined) row.amount = Number(b.amount) || 0;
      if (b.due_date !== undefined) row.due_date = b.due_date;
      if (b.frequency !== undefined) row.frequency = b.frequency;
      if (b.category !== undefined) row.category = b.category;
      if (b.status !== undefined) row.status = b.status;
      if (b.reminder_days !== undefined) row.reminder_days = Number(b.reminder_days) || 0;
      const { data, error } = await supabase.from('payments').update(row).eq('id', b.id).eq('user_id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      const { error } = await supabase.from('payments').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
