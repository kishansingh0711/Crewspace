# Putting CREWSPACE online
1. Push the project to a private GitHub repo. Check that .env is not in it.
2. On a Node host: build command `npm install && npm run setup-db && npm run build`, start command `npm start`.
3. Set these variables on the host: DATABASE_URL, DIRECT_URL, APP_URL (your https address), ENCRYPTION_KEY (long random text, never change it), GEMINI_API_KEY, the Google keys, and the Supabase or S3 storage keys (the host's own disk is not kept).
4. Email: free hosts often block SMTP ports (Render free does). Set BREVO_API_KEY (an API key, not the SMTP key) and EMAIL_FROM (a sender verified in Brevo).
5. In Google Cloud add the redirect URI APP_URL + /api/auth/google/callback
6. Never set DISABLE_LOGIN or LOGIN_OTP=false on a live site.
7. Run `npm run backup` often, and keep the files private.
