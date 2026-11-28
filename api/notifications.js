import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (b.generate && Array.isArray(b.items)) {
        const keys = b.items.map(i => i.event_key).filter(Boolean);
        let existingKeys = new Set();
        if (keys.length) {
          const { data: ex } = await supabase.from('notifications').select('event_key').eq('user_id', user.id).in('event_key', keys);
          existingKeys = new Set((ex || []).map(r => r.event_key));
        }
        const fresh = b.items.filter(i => i.event_key && !existingKeys.has(i.event_key))
          .map(i => ({ user_id: user.id, title: i.title, message: i.message, type: i.type || 'info', event_key: i.event_key, is_read: false }));
        if (fresh.length) await supabase.from('notifications').insert(fresh);
        return res.status(200).json({ inserted: fresh.length });
      }
      const row = { user_id: user.id, title: b.title || '', message: b.message || '', type: b.type || 'info', event_key: b.event_key || '', is_read: false };
      const { data, error } = await supabase.from('notifications').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const { all } = req.body || {};
      if (all) {
        const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
        if (error) throw error;
        return res.status(200).json({ ok: true });
      }
      const { id } = req.body || {};
      const { data, error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      const { error } = await supabase.from('notifications').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
