# CREWSPACE - quick start

1. Keep your `.env` (see `.env.example`): `DATABASE_URL`, `DIRECT_URL` and your keys.
2. `npm install`
3. `npm run dev` (updates the database tables), then open http://localhost:3000

## Login and roles
- Login is on. **Only the Admin email (`ADMIN_EMAIL`) becomes the Admin** - create that account before sharing the link.
- Team > copy invite link. People who sign up with it join your team as Members. Admin console makes teams and leaders.
- Members finish a task with "Submit for approval"; files stay private until a leader or the Admin approves.
- Anyone signing up without a code gets their own plain workspace.

## Google sign-in
Google Cloud > APIs & Services > Credentials > Create OAuth client ID (Web application). Authorised redirect URI:
`http://localhost:3000/api/auth/google/callback` (add the same path for your tunnel or hosted address).
Put the client ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart. While the consent screen is in "Testing", add each person as a test user or publish the app.

## Your keys
Copy `.env.example` to `.env`. Supported: LiveKit (meetings), Gemini (AI), SMTP or Gmail (email), Supabase (file storage).
Use Supabase Postgres: put its connection string in `DATABASE_URL`, run `npm run use:postgres`. Back to SQLite: `npm run use:sqlite`.

---
# CREWSPACE
Requirements: Node 20+, PostgreSQL (running).
1. Copy `.env.example` to `.env` and set DATABASE_URL
2. `npm install`
3. `npx prisma generate && npm run db`
4. `npm run dev`, then open /signup
5. `npm test` runs the unit tests

Optional features (email, SMS, video, S3 storage, Google Calendar, AI) work after you add their keys to `.env`. Settings > Integrations shows which are configured.

## Free email (no domain needed)
1. Turn on 2-Step Verification in your Google account.
2. Create an App password (Google Account > Security > App passwords).
3. Put `GMAIL_USER` and `GMAIL_APP_PASSWORD` in `.env`, then restart `npm run dev`.
Gmail allows roughly 500 emails per day, which is enough for OTP and alerts.

## Login code
- Every new login asks for a 6-digit code sent to your email (needs SMTP in .env). In `npm run dev`, if the email cannot be sent, the code is printed in the terminal.
- LOGIN_OTP=false turns the code off (testing only).

## Study Library
- Open to every signed-in user. Only PDF, up to 10 MB.
- Uploads are checked by the section's CR (max 2 per section) or by the Admin. Manage CRs at Admin > Class representatives.
- Files use the same storage settings as the rest of the app. `LIBRARY_QUOTA_MB` (default 800) limits the total library size.
- After updating, start with `npm run dev` once so the new database tables are created.
- Automations, Time Tracking, Tools, Analytics and Habits were removed. Their old database tables are kept so no data is lost.
