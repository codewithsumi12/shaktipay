import { json, ensureTables, sha256, getUser, createSession, cleanPhone, logLogin } from './_db.js';

export async function onRequestPost({ request, env }) {
  await ensureTables(env.DB);
  const body = await request.json().catch(() => ({}));
  const phone = cleanPhone(body.phone);
  const password = String(body.password || '');
  const user = await env.DB.prepare('SELECT * FROM users WHERE phone = ?').bind(phone).first();
  if (!user) { await logLogin(env.DB, phone, null, false); return json({ message: 'Account nahi mila. Pehle Register karo.' }, 404); }
  if (user.pass_hash !== await sha256(user.salt + password)) {
    await logLogin(env.DB, phone, user.name, false);
    return json({ message: 'Wrong password!' }, 401);
  }
  await logLogin(env.DB, phone, user.name, true);
  const token = await createSession(env.DB, phone);
  return json({ token, user: await getUser(env.DB, phone) });
}
