# ShaktiPay

Demo wallet app with a real database. Register with name + phone + password,
then sign in from any device — account, balance and transaction history are
saved in the database (Cloudflare D1), not just the browser.

Features: Register / Sign In with recovery code, Add Money, Send Money,
Mobile Recharge, Bill Payment, Transaction History.

Note: This is a demo wallet. No real money or UPI is involved.

## Stack
- Frontend: single `index.html` (HTML/CSS/JS)
- Backend: Cloudflare Pages Functions (`functions/api/`)
- Database: Cloudflare D1 (`users`, `sessions`, `transactions` tables)
- Passwords are stored hashed (SHA-256 with per-user salt), never in plain text.

## API
- `POST /api/register` — create account, returns token + recovery code
- `POST /api/login` — sign in, returns token
- `POST /api/reset` — reset password with recovery code
- `GET /api/me` — current user, balance, transactions (Bearer token)
- `POST /api/tx` — add/send/recharge/bill transaction (Bearer token)

Built by Suman Kumar Paswan.
