import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      return res.status(200).json(data || null);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const b = req.body || {};
      const row = {
        user_id: user.id, theme: b.theme || 'dark',
        notif_budgets: b.notif_budgets !== false, notif_payments: b.notif_payments !== false,
        notif_savings: b.notif_savings !== false, notif_unusual: b.notif_unusual !== false,
        notif_summary: b.notif_summary !== false,
      };
      const { data: ex } = await supabase.from('user_preferences').select('id').eq('user_id', user.id).maybeSingle();
      let r;
      if (ex) r = await supabase.from('user_preferences').update(row).eq('user_id', user.id).select().single();
      else r = await supabase.from('user_preferences').insert(row).select().single();
      if (r.error) throw r.error;
      return res.status(200).json(r.data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
