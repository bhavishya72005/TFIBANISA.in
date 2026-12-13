# TFIBANISA.in — TFI BANISALA ADDA

**Cinema Ante Banisa, Guess Cheyyi!**

An open-source (MIT) Telugu movie guessing game web app built for Telugu cinema fans on mobile and desktop. Features three fast, zero-AI local-matching games (**Blanks**, **Letter Rush**, and **Song Rush**), Google login via Supabase Auth, secure RPC-verified points, and All-Time / Weekly leaderboards.

---

## Features

- **3 Telugu Movie Games:**
  - **Blanks:** Classic letter-by-letter guessing (A–Z) or full-title input, 3 film-reel lives, and 2 clues per movie.
  - **Letter Rush:** Timed (5 / 10 / 15 min) challenge showing first letters of Movie, Hero, and Heroine — solve in any order!
  - **Song Rush:** Name 2 different songs from a movie within 30 seconds.
- **Zero-AI Instant Local Matching (`src/lib/matcher.js`):** Handles Telugu-English spelling equivalents (`ee`→`i`, `oo`→`u`, `w`→`v`, `bh/dh/kh/gh`→`b/d/k/g`, repeated letters), number words (`one`→`1`), `"part"`/`"chapter"` removal, sequel digit protection, and typo tolerance.
- **Devotional & Mythological Filter:** Off by default; players can toggle it before or during any game.
- **Secure Scoring & Auth:** Google sign-in via Supabase Auth, automatic profile creation trigger, Row Level Security (RLS), and a `submit_game_result` Postgres RPC that validates scores server-side.

---

## Beginner Setup Guide

### 1. Create the Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in.
2. Click **New Project**, choose your organization, give it a name (e.g. `tfibanisa`), set a strong database password, and pick the closest region (e.g., **Mumbai / South Asia (ap-south-1)**).
3. Wait ~2 minutes for the database to finish provisioning.

### 2. Run `schema.sql` then `seed.sql`
1. In your Supabase dashboard, open **SQL Editor** from the left sidebar.
2. Click **New Query**, copy the entire contents of `supabase/schema.sql`, paste it in, and click **Run**.
3. Open another **New Query**, copy the entire contents of `supabase/seed.sql`, paste it in, and click **Run**.
   - **Important:** `seed.sql` contains sample data (`SAMPLE DATA, VERIFY EVERY ROW BEFORE LAUNCH`). Review every movie, hero, heroine, and song before launching publicly.

### 3. Enable Google Login in Supabase & Add Site URLs
1. In [Google Cloud Console](https://console.cloud.google.com/), create a project (or reuse one) → **APIs & Services → OAuth consent screen** → External → fill app name (`TFIBANISA.in`) and support email.
2. Go to **Credentials → Create Credentials → OAuth client ID** → Application type: **Web application**.
3. Under **Authorized redirect URIs**, add your Supabase callback URL:
   ```text
   https://<YOUR-SUPABASE-PROJECT-REF>.supabase.co/auth/v1/callback
   ```
4. Copy the generated **Client ID** and **Client Secret**.
5. In Supabase Dashboard → **Authentication → Providers → Google**, toggle **Enable Sign in with Google**, paste the Client ID & Secret, and save.
6. In Supabase Dashboard → **Authentication → URL Configuration**:
   - **Site URL:** `https://tfibanisa.in` (or `http://localhost:5173` while testing locally).
   - **Redirect URLs:** Add all of these:
     - `http://localhost:5173/**`
     - `https://tfibanisa.in/**`
     - `https://www.tfibanisa.in/**`
     - `https://<your-render-service>.onrender.com/**`

### 4. Set Environment Variables
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. In Supabase Dashboard → **Project Settings → API**, copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`
3. Paste them into `.env`. Never put the `service_role` key in `.env` or anywhere in the frontend.

### 5. Run Locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

### 6. Push to GitHub (and Enable Keepalive Workflow)
1. Initialize git (if not already done) and push to a new GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial TFIBANISA.in release"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/tfibanisa-in.git
   git push -u origin main
   ```
2. Add GitHub Secrets so `.github/workflows/keepalive.yml` pings Supabase every 3 days (preventing the free tier from pausing):
   - Go to GitHub Repo → **Settings → Secrets and variables → Actions → New repository secret**.
   - Add `SUPABASE_URL` (your `VITE_SUPABASE_URL` value).
   - Add `SUPABASE_ANON_KEY` (your `VITE_SUPABASE_ANON_KEY` value).

### 7. Deploy on Render as a Static Site
1. Log in to [https://render.com](https://render.com) → **New + → Static Site**.
2. Connect your GitHub repository.
3. Configure:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
4. Under **Environment**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Under **Redirects/Rewrites**, add a Rewrite rule (also included via `public/_redirects` and `render.yaml`):
   - **Source:** `/*`
   - **Destination:** `/index.html`
   - **Action:** `Rewrite`
6. Click **Create Static Site**.

### 8. Connect `tfibanisa.in` from Spaceship (DNS Records)
1. In Render Dashboard → your Static Site → **Settings → Custom Domains**, click **Add Custom Domain** and add `tfibanisa.in` and `www.tfibanisa.in`.
2. Render will show the exact DNS values to point to. Usually:
   - For the root domain (`@` / `tfibanisa.in`): an **A** record pointing to Render's static IP (shown in your Render Custom Domain panel, typically `216.24.57.1` — always verify in Render's UI).
   - For `www`: a **CNAME** record pointing `www` to `<your-site>.onrender.com`.
3. Log in to [Spaceship](https://www.spaceship.com/) → **Domain List** → `tfibanisa.in` → **Advanced DNS** / **DNS Records**, add the A and CNAME records shown by Render, and remove conflicting parking records.
4. Wait 5–30 minutes for DNS propagation and SSL certificate issuance in Render.

### 9. How to Add More Movies from a Google Sheet
1. Open `movies_template.csv` in Google Sheets (**File → Import → Upload**).
2. Add rows following the columns (`title`, `aliases` separated by `|`, `year`, `hero_names`, `heroine_names`, `genre`, `is_devotional`, `difficulty`, `hint1`, `hint2`, `song1_title`, `song1_aliases`, `song2_title`, `song2_aliases`, `active`).
3. Download as CSV (**File → Download → Comma Separated Values (.csv)**) or generate `INSERT` statements to run in Supabase SQL Editor:
   - First insert any new heroes/heroines into `public.people` (checking for existing names so you don't duplicate).
   - Insert the movie into `public.movies` referencing those `people.id` UUIDs in `hero_ids` and `heroine_ids`.
   - Insert the 2 songs into `public.songs` referencing the new `movie.id`.
4. To review user-submitted `"Report my answer"` entries, open Supabase Dashboard → **Table Editor → reports** (only visible to admins in the dashboard) and add valid aliases to `movies.aliases`, `people.aliases`, or `songs.aliases`.

### 10. How to Run the Matcher & Room Tests
Run the Vitest unit tests for `src/lib/matcher.js` and `src/lib/rooms.js`:
```bash
npm test
```

---

## Multiplayer Rooms (Play With Friends)

### How Rooms Work
- **Zero extra database tables or servers:** Rooms run completely on **Supabase Realtime** (one channel per room named `room:CODE`) using **Presence** (live player list, ready status, automatic host migration) and **Broadcast** (`settings`, `start`, throttled `score_update`, `final_result`, `play_again`, `close_room`).
- **Exact room sizes:** Rooms support **7** or **15** players. The host's Start button stays disabled until the room reaches exact capacity.
- **Identical questions without syncing questions:** When the host starts a match, the host broadcasts a random numeric `seed` and synchronized `startAtMs` timestamp. Every player sorts the loaded movie pool by `id`, applies the room's devotional/game filter, and runs `mulberry32` seeded shuffle (`src/lib/rooms.js`) locally so everyone gets the exact same movie sequence.
- **Friendly match only:** Room games never call `submit_game_result` and never affect the main All-Time or Weekly leaderboards.

### Supabase Realtime Free-Plan Limits to Check
- **Concurrent connections:** Supabase Free plan allows up to **200 concurrent Realtime connections** across your project (plenty for multiple 7- or 15-player rooms at once).
- **Messages per second & monthly quota:** Free plan allows **100 messages/second** and **2 million Realtime messages/month**. To stay well inside free-tier limits, clients do **not** broadcast every answer — `useRoom.js` throttles `score_update` broadcasts to at most **once every 4 seconds** per player, plus one `final_result` broadcast at the end.
- **Verify in Supabase Dashboard:** Check **Project Settings → Billing / Usage** and **Realtime** settings to ensure Realtime is enabled on your project.

### How to Test Rooms Locally With Two (or More) Browser Windows
Because room session IDs and guest display names are stored in `sessionStorage` (which is isolated per browser tab/window):
1. Start the dev server with `npm run dev`.
2. Open `http://localhost:5173/rooms` in **Window 1** (or Tab 1), choose **7 Players**, enter a guest name, and click **Create Room**.
3. Click **Copy Invite Link** and paste it into **Window 2** (or an Incognito window / additional tabs).
4. Notice the live player counter (`2/7 joined`) and host settings updates in real time. *(To test starting a full 7-player match locally, open 7 browser tabs/windows to the invite link, or run `npm test` to verify `canStartRoom` and seeded shuffle logic.)*

---

## License

MIT License — see [LICENSE](LICENSE).
