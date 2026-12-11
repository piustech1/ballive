import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb } from './_firebaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const code = String(req.body?.code || '').toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'code is required' });
    return;
  }

  try {
    const db = getDb();
    const ref = db.ref(`pairing/${code}`);
    const snap = await ref.get();
    const record = snap.val();

    if (!record || Date.now() > record.expiresAt) {
      if (record) await ref.remove();
      res.status(200).json({ status: 'expired' });
      return;
    }

    if (record.status === 'approved' && record.customToken) {
      await ref.remove();
      res.status(200).json({ status: 'approved', customToken: record.customToken });
      return;
    }

    res.status(200).json({ status: 'pending' });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to check pairing status' });
  }
}
