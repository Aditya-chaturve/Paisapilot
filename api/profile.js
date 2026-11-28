import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      return res.status(200).json(data || null);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const b = req.body || {};
      const row = {
        user_id: user.id,
        name: b.name || '', college: b.college || '', current_city: b.current_city || '',
        hometown: b.hometown || '', living: b.living || 'Hostel',
        monthly_allowance: Number(b.monthly_allowance) || 0,
        other_income: b.other_income || '',
        starting_balance: Number(b.starting_balance) || 0,
        savings_target: Number(b.savings_target) || 0,
        currency: b.currency || '₹', onboarded: true,
      };
      const { data: existing } = await supabase.from('profiles').select('id').eq('user_id', user.id).maybeSingle();
      let result;
      if (existing) {
        result = await supabase.from('profiles').update(row).eq('user_id', user.id).select().single();
      } else {
        result = await supabase.from('profiles').insert(row).select().single();
      }
      if (result.error) throw result.error;
      return res.status(200).json(result.data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
