import { json, ensureTables, isAdmin } from '../_db.js';

export async function onRequestGet({ request, env }) {
  await ensureTables(env.DB);
  if (!isAdmin(request, env)) return json({ message: 'Admin key galat hai.' }, 401);
  const users = await env.DB.prepare(
    'SELECT phone, name, balance, created_at FROM users ORDER BY created_at DESC'
  ).all();
  const logs = await env.DB.prepare(
    'SELECT phone, name, success, created_at FROM login_logs ORDER BY id DESC LIMIT 200'
  ).all();
  const fmt = (t) => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  return json({
    users: (users.results || []).map((u) => ({ ...u, created_at: fmt(u.created_at) })),
    logs: (logs.results || []).map((l) => ({ ...l, created_at: fmt(l.created_at) })),
  });
}
