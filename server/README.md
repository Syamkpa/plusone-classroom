# Classroom server setup (Google sign-in, no API keys on devices)

This runs a small private server on Cloudflare Workers (free plan). With it:
- Students sign in with their Google account on any device. Only the Gmail addresses you list can get in.
- The Claude and ElevenLabs API keys stay on the server. No device ever asks for them.
- Sandra's learning record and the NCERT textbooks are kept on the server and shared by all her devices.

You do this once, in about 20 minutes. Menu names on these websites can change slightly over time.

---

## Part A – Google sign-in (Google Cloud, free)
1. Open **console.cloud.google.com** and sign in with your Gmail.
2. At the top, open the project list → **New project** → name it `Plus One Classroom` → **Create**, then select it.
3. Open the menu → **Google Auth Platform** (older name: APIs & Services → OAuth consent screen) → **Get started**.
   - App name: `Plus One Classroom`. Support email: your Gmail.
   - Audience: **External**. Contact email: your Gmail. Accept the policy → **Create**.
4. **Audience** → **Test users** → **Add users** → add **Sandra's Gmail** and **your Gmail** → Save.
   (Leave the app in *Testing*. Only these test users can sign in, which adds extra protection.)
5. **Clients** → **Create client** → Application type **Web application** → name `Plus One portal`.
   - **Authorized JavaScript origins** → Add URI → `https://syamkpa.github.io`
   - **Create**, then copy the **Client ID** (ends with `.apps.googleusercontent.com`). It is not a secret.

## Part B – The server (Cloudflare Workers, free)
1. Sign up at **dash.cloudflare.com** (free plan, no domain needed).
2. **Storage & Databases → KV** → **Create** → name `plusone-classroom` → Create.
3. **Compute (Workers) → Workers & Pages** → **Create** → **Start with Hello World** → name it `plusone-api` → **Deploy**.
4. Click **Edit code**. Delete everything in `worker.js`, paste the whole of [`server/worker.js`](worker.js) from this repo, and click **Deploy**.
5. Go back to the worker → **Settings** → **Bindings** → **Add binding** → **KV namespace**.
   Variable name: `MEM`. KV namespace: `plusone-classroom`. Save.
6. **Settings → Variables and Secrets** → **Add** each of these, then **Deploy**:

   | Type | Name | Value |
   |---|---|---|
   | Secret | `ANTHROPIC_API_KEY` | your Claude API key (`sk-ant-…`) |
   | Secret | `ELEVENLABS_API_KEY` | your ElevenLabs API key (for the CS teacher's voice) |
   | Secret | `SESSION_SECRET` | any long random text, at least 32 characters (use a password generator) |
   | Text | `GOOGLE_CLIENT_ID` | the Client ID from Part A |
   | Text | `ALLOWED_EMAILS` | Sandra's Gmail and your Gmail, separated by a comma |
   | Text | `ADMIN_EMAILS` | your Gmail (only the admin can upload the textbooks) |
   | Text | `ALLOWED_ORIGIN` | `https://syamkpa.github.io` |

7. Copy the worker's address, like `https://plusone-api.<your-name>.workers.dev`. Open it in a browser; it should show `{"ok":true,…}`.

## Part C – Connect the portal
1. Put the worker address and the Google Client ID into `CONFIG.apiBase` and `CONFIG.googleClientId` at the top of `index.html` (or send both to Claude to do it). Neither is secret.
2. Open the portal → **Sign in with Google** with **your** Gmail. Your existing progress on that device is uploaded to the server automatically.
3. **Settings ⚙︎ → NCERT textbooks → Upload book pack to server** → pick `plusone-ncert-books.json`. This is done once.
4. On Sandra's phone or laptop: open the portal → **Sign in with Google** with her Gmail. Her books, progress and teachers are all there.

## Managing access
- **Add a person:** add their Gmail to `ALLOWED_EMAILS` (and as a Google test user in Part A, step 4).
- **Remove a person:** delete their Gmail from `ALLOWED_EMAILS`. They are locked out immediately, even if already signed in.
- Sign-ins last 30 days on each device, then Google sign-in is asked again (usually one tap).
- **Change a key:** update the secret in Cloudflare. No device needs changing.
