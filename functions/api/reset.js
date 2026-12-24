import { json, ensureTables, sha256, cleanPhone } from './_db.js';

export async function onRequestPost({ request, env }) {
  await ensureTables(env.DB);
  const body = await request.json().catch(() => ({}));
  const phone = cleanPhone(body.phone);
  const code = String(body.code || '').trim().toUpperCase();
  const password = String(body.password || '');
  if (password.length < 4) return json({ message: 'Password kam se kam 4 character ka rakho.' }, 400);
  const user = await env.DB.prepare('SELECT * FROM users WHERE phone = ?').bind(phone).first();
  if (!user || user.code_hash !== await sha256(user.salt + code)) {
    return json({ message: 'Phone ya recovery code galat hai.' }, 401);
  }
  await env.DB.prepare('UPDATE users SET pass_hash = ? WHERE phone = ?')
    .bind(await sha256(user.salt + password), phone).run();
  return json({ ok: true });
}
