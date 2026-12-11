import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb } from './_firebaseAdmin.js';

const PAIRING_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I ambiguity
const PAIRING_TTL_MS = 10 * 60 * 1000;

function generateCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += PAIRING_CODE_CHARS[Math.floor(Math.random() * PAIRING_CODE_CHARS.length)];
  }
  return code;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const db = getDb();
    let code = generateCode();
    let ref = db.ref(`pairing/${code}`);

    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await ref.get();
      if (!existing.exists()) break;
      code = generateCode();
      ref = db.ref(`pairing/${code}`);
    }

    const expiresAt = Date.now() + PAIRING_TTL_MS;
    await ref.set({ status: 'pending', createdAt: Date.now(), expiresAt });

    res.status(200).json({ code, expiresAt });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to create pairing code' });
  }
}
