export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function ensureTables(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      phone TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      salt TEXT NOT NULL,
      pass_hash TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS login_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      name TEXT,
      success INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      label TEXT NOT NULL,
      amt REAL NOT NULL,
      created_at TEXT NOT NULL
    )`),
  ]);
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomText(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return [...arr].map((n) => chars[n % chars.length]).join('');
}

export async function getUser(db, phone) {
  const user = await db.prepare('SELECT phone, name, balance FROM users WHERE phone = ?').bind(phone).first();
  if (!user) return null;
  const tx = await db.prepare(
    'SELECT label, amt, created_at FROM transactions WHERE phone = ? ORDER BY id DESC LIMIT 50'
  ).bind(phone).all();
  return {
    phone: user.phone,
    name: user.name,
    balance: user.balance,
    transactions: (tx.results || []).map((t) => ({
      label: t.label,
      amt: t.amt,
      when: new Date(t.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    })),
  };
}

export async function authPhone(request, db) {
  const header = request.headers.get('Authorization') || '';
  const token = header.replace('Bearer ', '').trim();
  if (!token) return null;
  const row = await db.prepare('SELECT phone FROM sessions WHERE token = ?').bind(token).first();
  return row ? row.phone : null;
}

export async function createSession(db, phone) {
  const token = randomText(40);
  await db.prepare('INSERT INTO sessions (token, phone, created_at) VALUES (?, ?, ?)')
    .bind(token, phone, new Date().toISOString()).run();
  return token;
}

export function cleanPhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

export function isAdmin(request, env) {
  const key = request.headers.get('x-admin-key') || '';
  return Boolean(env.ADMIN_KEY) && key === env.ADMIN_KEY;
}

export async function logLogin(db, phone, name, success) {
  try {
    await db.prepare('INSERT INTO login_logs (phone, name, success, created_at) VALUES (?, ?, ?, ?)')
      .bind(phone, name || null, success ? 1 : 0, new Date().toISOString()).run();
  } catch (e) { /* logging must never break login */ }
}
