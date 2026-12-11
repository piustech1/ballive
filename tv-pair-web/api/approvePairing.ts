import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, getAdminAuth, requireAuth } from './_firebaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let uid: string;
  try {
    uid = await requireAuth(req.headers.authorization);
  } catch {
    res.status(401).json({ error: 'Sign in before approving a TV pairing code.' });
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
      res.status(404).json({ error: 'This code has expired. Generate a new one on the TV.' });
      return;
    }
    if (record.status === 'approved') {
      res.status(409).json({ error: 'This code has already been used.' });
      return;
    }

    const customToken = await getAdminAuth().createCustomToken(uid);
    await ref.update({ status: 'approved', customToken, approvedAt: Date.now() });

    res.status(200).json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to approve pairing code' });
  }
}
