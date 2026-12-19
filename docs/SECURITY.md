# Privacy, authentication and deployment limits

## User data

On-device recognition runs in the browser. Model assets are fetched from Sanjaya. Server mode explicitly sends image pixels to the application server. The Gemini option sends pixels to Google as well. Do not submit private, personal or sensitive content to Gemini. See [Google's unpaid-service terms](https://ai.google.dev/gemini-api/terms). Browser speech and microphone services may process audio or text online. Disable speech and type questions when needed.

The app does not persist photos or scan results to a database. Coordinates are displayed in a local, fictional SOS preview only. No real contact is used. The browser may keep local language and speech preferences. Use Forget this scan, sign out, and close the tab on shared devices. Clipboard data is outside application control. The hosting layer can process request metadata.

## Account boundary

Registration and login use a nickname and a password of at least 12 characters and at most 72 UTF-8 bytes. The server creates a synthetic identifier under accounts.sanjaya.invalid. No email ownership is asserted. No email recovery or Google OAuth is offered. Use a password manager. Registration is delegated to the register-sanjaya Supabase Edge Function with JWT verification and an independent server token check. The service-role credential exists only in the Edge runtime. Session cookies are HttpOnly, SameSite Strict, and Secure in production. Preference metadata is never used for authorization. Sign-out removes local cookies and requests Supabase session revocation.

## Limits

The server checks origins, file size, decoded pixels, formats and single-frame input. Upload and signup limits run in memory per instance. Add coordinated abuse prevention and monitoring before a large public launch. The CSP restricts network origins and embedding but still allows inline Next.js scripts and WebAssembly. Use a nonce-based policy for further hardening. The Supabase security advisor flagged disabled leaked-password protection. Neither password recovery, multi-factor authentication nor independent penetration testing has been completed.

Never log passwords, tokens, recognized text, image bodies or coordinates. Keep environment files untracked. Server error categories are deliberately generic. Input text and model results are untrusted plain text. QR results never open automatically.
