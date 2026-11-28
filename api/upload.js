import supabase from './db-client.js';
import { cors, guard } from './_helper.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const user = await guard(req, res); if (!user) return;
  try {
    if (req.method === 'POST') {
      const { fileName, fileBase64, contentType } = req.body || {};
      if (!fileBase64) return res.status(400).json({ error: 'file required' });
      const safe = `${user.id}/${Date.now()}-${String(fileName || 'receipt').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const buffer = Buffer.from(fileBase64, 'base64');
      const { error } = await supabase.storage.from('receipts').upload(safe, buffer, { contentType: contentType || 'image/jpeg', upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('receipts').getPublicUrl(safe);
      return res.status(200).json({ url: data.publicUrl });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
}
