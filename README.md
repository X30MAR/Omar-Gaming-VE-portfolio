# Omar — Gaming Video Editor Portfolio (Supabase edition)

Static site for **GitHub Pages**. Projects and contact links live in **Supabase** (database + storage) and are managed from a
private dashboard (Email + Password). Nothing secret is in the website: only the public URL and public "anon" key.

```
index.html  css/style.css  js/script.js          the site + dashboard (design unchanged)
js/config.js                                     <- your Supabase URL + public anon key go here
js/vendor/supabase.js                            Supabase client library (vendored, no CDN)
supabase/setup.sql                               database tables, security policies, storage buckets (run once)
.github/workflows/keepalive.yml                  optional: stops the free plan from pausing the project
assets/ , index.html's data block                your existing projects + images (used for the one-time import and as an offline fallback)
```

## One-time setup (about 10 minutes)
1. **Create a Supabase project** at supabase.com (free plan is fine).
2. **Create your admin user:** Authentication -> Users -> *Add user* -> your email + a strong password, tick *Auto Confirm User*.
3. **Turn off public sign-ups:** Authentication -> Sign In / Providers (Settings) -> disable *Allow new users to sign up*.
4. **Run the SQL:** open `supabase/setup.sql`, replace `YOUR_EMAIL_HERE` with the email from step 2, paste it in SQL Editor -> Run.
   (It creates the tables, the Row Level Security + Storage policies and the two buckets. Safe to run again.)
5. **Connect the site:** Project Settings -> API: copy *Project URL* and the *anon / publishable* key into `js/config.js`.
   Never use the `service_role` / secret key anywhere in this site.
6. **Publish to GitHub Pages** as usual (put the folder contents at the repo root).
7. **Import your current projects (once):** open `https://YOUR-SITE/#admin` (or the small "Admin" link in the footer), sign in, click
   **Import now**. All projects (info, images, order, hidden/visible) and contact links are copied into Supabase.
   After that, the dashboard is your single source of truth.
8. *(Optional)* Keep the free project awake: GitHub repo -> Settings -> Secrets and variables -> Actions -> Variables ->
   add `SUPABASE_URL` and `SUPABASE_ANON_KEY` (same public values). The included workflow pings it every 3 days.

## Daily use
`#admin` -> sign in -> add / edit / delete / hide / show / reorder projects and contact links, upload or replace thumbnails.
Every action is saved instantly and is live for visitors (closing the dashboard refreshes the page).
On upload: your **original is stored untouched** in the private `originals` bucket; the browser makes an optimized WebP
(longest side 1600 px, quality 82; both adjustable in `js/config.js`) plus a tiny blurred preview for the blur-up effect, and uploads them to the public `thumbnails` bucket.
Originals are never deleted by the dashboard (not even when you replace a thumbnail or delete a project).

## Security model
* Visitors (anon key) can only **read** published projects and visible contacts, and view the public thumbnail files.
* Only the user listed in `public.admin_users` can insert / update / delete rows or upload / delete files (RLS + Storage policies, see `setup.sql`).
  A logged-in stranger without that row is refused by the database, not just by the page.
* The `originals` bucket is private. Link formats are validated in the database (http(s) for projects; http(s)/mailto/tel for contacts).

## Notes
* If Supabase is unreachable (or before the import), the site falls back to the built-in snapshot in `index.html` (`<script id="data">`) and local `assets/` images, so keep those until you are happy; after that you may delete `assets/images/thumbnails` and `assets/images/previews` (the hero images stay).
* Supabase free plan: 1 GB storage, 50 MB per file, 5 GB transfer/month, project pauses after 7 days of inactivity (see the keep-alive step).
