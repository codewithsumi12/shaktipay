import { json, ensureTables, getUser, authPhone } from './_db.js';

export async function onRequestGet({ request, env }) {
  await ensureTables(env.DB);
  const phone = await authPhone(request, env.DB);
  if (!phone) return json({ message: 'Login required.' }, 401);
  return json({ user: await getUser(env.DB, phone) });
}
