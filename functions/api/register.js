import { json, ensureTables, sha256, randomText, getUser, createSession, cleanPhone } from './_db.js';

export async function onRequestPost({ request, env }) {
  await ensureTables(env.DB);
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 60);
  const phone = cleanPhone(body.phone);
  const password = String(body.password || '');
  if (!name || phone.length !== 10 || password.length < 4) {
    return json({ message: 'Naam, 10-digit phone aur kam se kam 4 character ka password dalo.' }, 400);
  }
  const existing = await env.DB.prepare('SELECT phone FROM users WHERE phone = ?').bind(phone).first();
  if (existing) return json({ message: 'Is phone se account pehle se hai. Sign In karo.' }, 409);
  const salt = randomText(16);
  const recoveryCode = randomText(6);
  await env.DB.prepare(
    'INSERT INTO users (phone, name, salt, pass_hash, code_hash, balance, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
  ).bind(phone, name, salt, await sha256(salt + password), await sha256(salt + recoveryCode), new Date().toISOString()).run();
  const token = await createSession(env.DB, phone);
  return json({ token, recoveryCode, user: await getUser(env.DB, phone) });
}
