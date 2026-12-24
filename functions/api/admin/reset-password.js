import { json, ensureTables, isAdmin, sha256, cleanPhone } from '../_db.js';

export async function onRequestPost({ request, env }) {
  await ensureTables(env.DB);
  if (!isAdmin(request, env)) return json({ message: 'Admin key galat hai.' }, 401);
  const body = await request.json().catch(() => ({}));
  const phone = cleanPhone(body.phone);
  const password = String(body.password || '');
  if (password.length < 4) return json({ message: 'Password kam se kam 4 character ka rakho.' }, 400);
  const user = await env.DB.prepare('SELECT salt FROM users WHERE phone = ?').bind(phone).first();
  if (!user) return json({ message: 'Is phone ka account nahi mila.' }, 404);
  await env.DB.prepare('UPDATE users SET pass_hash = ? WHERE phone = ?')
    .bind(await sha256(user.salt + password), phone).run();
  await env.DB.prepare('DELETE FROM sessions WHERE phone = ?').bind(phone).run();
  return json({ ok: true });
}
