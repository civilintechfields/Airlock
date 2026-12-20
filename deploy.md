# Airlock: deploy guide

Airlock is a public, multi-user web app. Each person signs up with email + password, must turn on two-factor login, and stores secrets (passwords, PINs, text, photos) that can only be released after waiting, completing tasks, and getting a keyholder's approval. A keyholder is simply another Airlock user.

**Stack:** Next.js on Vercel, Postgres on Neon (connected directly, one variable), Resend for email.

---

## 1. What you need
GitHub account, Vercel account, Neon account, Resend account, and ideally a domain name (Resend can only email other people from a verified domain, and signup depends on email).

## 2. Database: Neon (no Vercel integration)
1. Sign in at neon.tech and create a project (pick the region closest to your Vercel region).
2. Click **Connect** on the project dashboard, choose the **pooled connection** string, and copy it. It looks like `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`.
3. That is your only database variable: `DATABASE_URL`.
4. Tables are created automatically on the first request. If you prefer to do it by hand, paste `schema.sql` into Neon's SQL Editor and run it (safe to run twice).
5. If you used an earlier version of this project in the same database, its tables have different names (`items`, `requests`) and are simply ignored. Use a fresh Neon project to keep things tidy.

## 3. Email: Resend
1. Create an account and an API key.
2. **Add and verify your domain** (add the DNS records Resend shows you). Without this, mail only goes to your own address and nobody else can sign up.
3. Choose a sender, e.g. `Airlock <hello@yourdomain.com>`.

## 4. Code to GitHub
Create a private repo and upload the contents of this folder so that `package.json` is at the top of the repo (not inside a subfolder).

## 5. Vercel
1. **Add New > Project**, import the repo. Framework should show **Next.js**; leave Output Directory blank.
2. If your files sit in a subfolder, set **Settings > General > Root Directory** to that folder.
3. Under **Environment Variables** add these seven (see `.env.example`):

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `MASTER_KEY` | long random string (`openssl rand -hex 32`). **Back it up.** Losing it makes stored secrets unrecoverable. |
| `SESSION_SECRET` | another long random string |
| `RESEND_API_KEY` | from Resend |
| `MAIL_FROM` | e.g. `Airlock <hello@yourdomain.com>` |
| `APP_URL` | your site, e.g. `https://airlock.vercel.app` (no trailing slash). Set it after the first deploy and redeploy. |
| `CRON_SECRET` | optional random string for the reminder job |

No passwords are stored in env. Accounts live in the database (passwords hashed with scrypt, secrets encrypted with AES-256-GCM).
4. Deploy. If you change a variable later, redeploy.

## 6. Reminders (optional)
`vercel.json` runs `/api/cron` once a day (free-plan limit), enough for capsule-unlock emails. For check-in reminders every 15 minutes, set `CRON_SECRET` and add a free job at cron-job.org calling `https://YOUR-APP/api/cron?key=YOUR_CRON_SECRET`.

## 7. How people use it
1. **Sign up** with email and a 10+ character password, click the emailed verification link, log in.
2. **Two-factor is mandatory.** First login forces setup: add the key to an authenticator app, enter the code, and save the 8 one-time recovery codes. Nothing else works until this is done.
3. **Add a keyholder first.** The keyholder must already have an Airlock account (they sign up the same way). The owner types their Airlock email when saving a secret. A keyholder is required for vault items, can never be changed or removed, and cannot be yourself.
4. **Add a secret** (text, password, PIN or photo) and pick rules:

| Preset | Requirements |
|---|---|
| Impulse guard | 30 min wait, typed phrase |
| Standard | 24 h wait, 2 check-ins, 100-word reflection, typed phrase |
| Strict | 72 h wait, 3 check-ins spaced about 20 h, reflection, typed phrase |

   Optionally add **0, 1 or 2 random extra tasks** per request, picked at random from: read a Bible passage (timer plus detail quiz, and the keyholder confirms), a puzzle, or copy a passage.
5. **Request access.** Complete the steps in order: wait, check-ins, reflection, extra tasks, typed phrase.
6. **Keyholder approves.** The keyholder gets an email, opens the **Keyholder** tab, verifies the person independently (call or video), and approves. Approval lasts 30 minutes.
7. **Reveal** for 5 minutes. Afterwards the app forces you to change the secret on the device and save the new one.
8. **Time capsules** open on a date and cannot be opened or deleted before it. **Weaker rules** and **deletion** take 7 days; stronger rules apply instantly.

## 8. Accounts and security
- Login is limited to 5 wrong attempts, then a 15 minute lock. Forgotten password: use the reset link. You still need your 2FA code afterwards, or a recovery code.
- Lost your phone: log in with a recovery code, each works once.
- Items per user are capped at 20, photos at about 2 MB each.
- Sessions last 7 days.

## 9. Honest limits (read before opening to the public)
- **You, the operator, can decrypt everyone's secrets.** `MASTER_KEY` and the database are both yours. Tell your users plainly in a privacy note and only store what you would accept holding for them. A zero-knowledge design would need each user's own key, which cannot work with "wait, then reveal".
- A keyholder who is a throwaway account created by the owner defeats the feature. Airlock cannot know two accounts are the same person.
- Reading checks cannot prove someone read a text. The keyholder conversation is the real check.
- There is no account deletion, admin panel, or email-change feature yet.
- Browser push notifications are not included, reminders use email.

## 10. Troubleshooting
| Problem | Fix |
|---|---|
| "No Output Directory named public found" | Vercel is not treating it as Next.js. Check Root Directory points at the folder with `package.json` and that Framework Preset is Next.js with Output Directory blank. |
| Build error mentioning `DATABASE_URL` | Add it in Vercel env vars and redeploy |
| Signup says it could not send the email | Domain not verified in Resend, or `RESEND_API_KEY` / `MAIL_FROM` / `APP_URL` wrong |
| Keyholder "No Airlock account with that email" | They must sign up and verify their email first |
| Photo rejected | Use a normal photo, it is shrunk in the browser to under about 2 MB |
| Locked out | Use a recovery code, or the reset link if the password is the problem |
