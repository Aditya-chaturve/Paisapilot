import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('budgets').select('*').eq('user_id', user.id).order('category');
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.month || !b.category) return res.status(400).json({ error: 'Month and category required' });
      const { data: existing } = await supabase.from('budgets').select('id').eq('user_id', user.id).eq('month', b.month).eq('category', b.category).maybeSingle();
      let result;
      if (existing) result = await supabase.from('budgets').update({ amount: Number(b.amount) || 0 }).eq('id', existing.id).select().single();
      else result = await supabase.from('budgets').insert({ user_id: user.id, month: b.month, category: b.category, amount: Number(b.amount) || 0 }).select().single();
      if (result.error) throw result.error;
      return res.status(201).json(result.data);
    }
    if (req.method === 'PUT') {
      const { id, amount } = req.body || {};
      const { data, error } = await supabase.from('budgets').update({ amount: Number(amount) || 0 }).eq('id', id).eq('user_id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      const { error } = await supabase.from('budgets').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
