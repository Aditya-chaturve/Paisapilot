import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.title) return res.status(400).json({ error: 'Title required' });
      const row = { user_id: user.id, title: String(b.title).trim(), target_amount: Number(b.target_amount) || 0, saved_amount: Number(b.saved_amount) || 0, deadline: b.deadline || '', icon: b.icon || 'Target' };
      const { data, error } = await supabase.from('savings_goals').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const b = req.body || {};
      const row = {};
      if (b.title !== undefined) row.title = b.title;
      if (b.target_amount !== undefined) row.target_amount = Number(b.target_amount) || 0;
      if (b.saved_amount !== undefined) row.saved_amount = Number(b.saved_amount) || 0;
      if (b.deadline !== undefined) row.deadline = b.deadline;
      if (b.icon !== undefined) row.icon = b.icon;
      const { data, error } = await supabase.from('savings_goals').update(row).eq('id', b.id).eq('user_id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      const { error } = await supabase.from('savings_goals').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
