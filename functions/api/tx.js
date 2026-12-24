import { json, ensureTables, getUser, authPhone } from './_db.js';

export async function onRequestPost({ request, env }) {
  await ensureTables(env.DB);
  const phone = await authPhone(request, env.DB);
  if (!phone) return json({ message: 'Login required.' }, 401);
  const body = await request.json().catch(() => ({}));
  const type = String(body.type || '');
  const label = String(body.label || 'Transaction').slice(0, 80);
  const amt = Number(body.amt);
  if (!['add', 'send', 'recharge', 'bill'].includes(type) || !amt || amt <= 0 || amt > 1000000) {
    return json({ message: 'Sahi amount dalo.' }, 400);
  }
  const user = await env.DB.prepare('SELECT balance FROM users WHERE phone = ?').bind(phone).first();
  if (type !== 'add' && amt > user.balance) {
    return json({ message: 'Balance kam hai. Pehle Add Money karo.' }, 400);
  }
  const signed = type === 'add' ? amt : -amt;
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET balance = balance + ? WHERE phone = ?').bind(signed, phone),
    env.DB.prepare('INSERT INTO transactions (phone, label, amt, created_at) VALUES (?, ?, ?, ?)')
      .bind(phone, label, signed, new Date().toISOString()),
  ]);
  return json({ user: await getUser(env.DB, phone) });
}
