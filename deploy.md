# Airlock: deploy guide (no email needed)

Airlock is a public, multi-user web app. People sign up with a username and password, must turn on two-factor login, and store secrets that are released only after waiting, completing tasks and getting a keyholder's approval. A keyholder is simply another Airlock user. **No email service is used anywhere.**

**Stack:** Next.js on Vercel and Postgres on Neon, connected directly. Three environment variables in total.

## 1. Database: Neon
1. Sign in at neon.tech and create a project.
2. Click **Connect**, choose the **pooled connection** string, copy it. That is `DATABASE_URL`.
3. Tables (`air_users`, `air_items`, `air_requests`) are created automatically on the first request. Or paste `schema.sql` into Neon's SQL Editor (safe to run twice). Tables from earlier versions of this project have different names and are ignored.

## 2. Code to GitHub
Create a private repo and upload this folder's contents so `package.json` is at the top of the repo.

## 3. Vercel
1. **Add New > Project**, import the repo. Framework: Next.js. Leave Output Directory blank. If your files sit in a subfolder, set **Settings > General > Root Directory** to it.
2. Add three environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `MASTER_KEY` | long random string (`openssl rand -hex 32`). **Back it up.** Losing it makes stored secrets unrecoverable. |
| `SESSION_SECRET` | another long random string |

3. Deploy (redeploy after changing a variable).

## 4. How people use it
1. **Sign up** with a username (3 to 24 letters, numbers, underscores) and a 10+ character password.
2. **Two-factor is mandatory.** The first screen forces setup: add the key to an authenticator app, enter the code, and save the 8 recovery codes.
3. **Keyholder (optional).** Every account has a keyholder code (Security tab). To pick someone as your keyholder, they sign up, finish 2FA, and send you their code. You can enter it when saving a vault item, or **add one later** from the vault's card (only while no request is running). Adding a keyholder is instant because it only makes the vault stronger. Once set it is permanent, can't be your own, and only works for accounts that finished 2FA. Without a keyholder the vault still works: the waiting, tasks and reveal window all apply, but nobody else has to approve.
4. **Add a secret** (text, password, PIN or photo) and choose rules:

| Preset | Requirements |
|---|---|
| Impulse guard | 30 min wait, typed phrase |
| Standard | 24 h wait, 2 check-ins, 100-word reflection, typed phrase |
| Strict | 72 h wait, 3 check-ins about 20 h apart, reflection, typed phrase |

   Optionally add 0, 1 or 2 random extra tasks per request: read a Bible passage (timer, detail quiz, and keyholder confirmation), a puzzle, or copy a passage.
5. **Request access** and work through the steps in order. Check-ins have time windows, and missing one resets progress.
6. **Keyholder approves** (only if the item has one). There are no emails, so **message your keyholder** (WhatsApp, call) to open Airlock > Keyholder tab. That tab refreshes every 15 seconds. They verify you by call or video, then approve. Approval lasts 30 minutes.
7. **Reveal** for 5 minutes. If rotation is on (the default for text secrets), the item then asks you to change the secret on the device and save the new value, so the revealed one stops working. You choose this per item with the "Require a new secret after every reveal" option. Turning rotation **on** is instant, turning it **off** takes 7 days. Photos are never rotated.
8. **Time capsules** open on a date and can't be opened or deleted before then. Weaker rules and deletion take 7 days. Stronger rules apply instantly.

## 4b. Moving in secrets you already use
Open **My vaults > Import existing secrets** and paste one per line as `name: secret` (up to 20 at a time). Pick the rules, optional keyholder code and rotation settings once and they apply to every line. Everything is encrypted before it is stored.

Tick **"I will change each one on its device right after importing"** (recommended). Each imported item then asks for a new value straight away. Do that: set a new random password on the device, save it in Airlock, and the old one you still remember stops working. If you skip it, the imported secret stays valid and you may still know it, so the vault only helps if you really forget it.

## 4c. Upgrading a deployment that is already live
No manual migration. Every startup runs idempotent statements that create what is missing and upgrade existing tables in place, keeping all users, secrets and requests. This release adds the rotation columns (existing items keep rotation on) and repairs any photo item that was stuck waiting for a rotation. Redeploy and you are done. Keep the same `MASTER_KEY` and `SESSION_SECRET`, or stored secrets and logins stop working.

## 4d. Migrating from the old single-user Time Vault
If you have secrets stored in the earlier Time Vault app, move them into your Airlock account with the included script. It runs on your own computer (Node 18+), reads the old database, decrypts each secret with the old key, and re-encrypts it with your Airlock account's key.

1. Sign up in Airlock and finish 2FA, so your account exists.
2. In the project folder run `npm install` once.
3. Try a dry run first (nothing is written):
```
OLD_DATABASE_URL="postgres://old-db-connection-string" \
OLD_MASTER_KEY="the old app's MASTER_KEY" \
DATABASE_URL="your Airlock Neon connection string" \
MASTER_KEY="your Airlock MASTER_KEY" \
node scripts/migrate-from-timevault.mjs --user yourusername --dry-run
```
4. Run it again without `--dry-run` to do the move.

Leave out `OLD_DATABASE_URL` if the old tables are in the same Neon database, and `OLD_MASTER_KEY` if the key is unchanged. On Windows PowerShell set the variables first with `$env:NAME="value"`.

What is carried over: titles, text and photo secrets, time capsules (with their unlock dates), rules (preset, check-ins, reflection, extra tasks), pending rotation flags, scheduled deletions and creation dates. What is not: old access requests (they restart fresh), the old login and 2FA, and keyholders. Old keyholders were email addresses, but Airlock keyholders are accounts, so the script lists the affected items and you use **Add a keyholder** on each card. Re-running is safe: items already copied are skipped. Items that cannot be decrypted are reported and the script exits with an error, which usually means a wrong `OLD_MASTER_KEY`. The old tables are only read, never changed, so keep them until you have checked everything.

## 5. Accounts and recovery
- 5 wrong logins locks the account for 15 minutes. No more than 5 signups per hour from one network.
- **Forgot password:** on the login screen choose "Forgot password" and enter your username, a 2FA code or an unused recovery code, and a new password.
- **Lost your phone:** log in with a recovery code (each works once).
- If you lose both your password and your authenticator and recovery codes, the account cannot be recovered. This is deliberate: there is no email back door.
- Limits: 20 items per user, photos about 2 MB each, sessions last 7 days.

## 6. Why not Neon Auth?
It is a separate managed login service with its own SDK and extra environment variables, and it would not remove the need for the keyholder, 2FA and recovery logic built here. Airlock's own accounts are simpler to run and are covered by the automated tests.

## 7. Honest limits
- **You, the operator, can decrypt everyone's secrets** (you hold `MASTER_KEY` and the database). Tell users plainly, and only hold what you are willing to hold.
- **No keyholder = self-discipline only.** Without one, you are the only check, and reading tasks are verified by the quiz alone.
- **Keyholder cheating:** without email checks, an owner could create a second account and use it as their own keyholder. Airlock cannot tell two accounts belong to one person. Only pick a real person, and keyholders should verify by call.
- Reading checks can't prove someone read a text. The keyholder conversation is the real check.
- No email, push notifications or reminders: owners and keyholders must open the app. No account deletion or admin panel yet.

## 8. Troubleshooting
| Problem | Fix |
|---|---|
| "No Output Directory named public found" | Root Directory must be the folder containing `package.json`; Framework Preset Next.js; Output Directory blank |
| "Server is not configured: DATABASE_URL is missing" | Add `DATABASE_URL` in Vercel and redeploy |
| "Server error" at signup | Check Vercel > Logs for the underlying message; usually a wrong or truncated `DATABASE_URL` |
| "That keyholder code is not valid" | They must have an account that finished 2FA; copy the code exactly |
| Locked out | Use recovery code login or "Forgot password" |
