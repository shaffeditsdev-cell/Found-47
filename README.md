# Found47 website and admin dashboard

React + Vite, with Supabase for the database, sign-in and media storage. Needs Node 20.19 or newer.

    npm install
    npm run dev            # website at http://localhost:5173, dashboard at /admin/
    npm run build          # production site + dashboard in dist/
    npm run build:single   # the public site as one HTML file in dist-single/ (no dashboard)

## How it works

- **Website (`/`)** shows the latest *published* version of the content, loaded from Supabase.
  If the database can't be reached, it shows the last version the browser saw, or the
  built-in content in `src/content/defaults.js`.
- **Dashboard (`/admin/`)** edits a single *draft*. Save the draft, preview it
  (`/?preview=draft`, staff only), then publish. Every publish is kept in **Versions** and can be
  previewed or restored.
- Bookings, enquiries, notes, reminders, blocked dates and media are saved immediately
  (they are not part of the draft).
- Enquiries come from the website's enquiry form and price calculator. The price calculator still
  opens WhatsApp as before, and also records the request.

## Scroll film

A coloured pencil-sketch 3D walkthrough of the venue plays behind the page as visitors scroll (`src/components/film/`).

- Frames are images in `public/film/`: `d/` for wide screens, `m/` for phones. Deploy that folder with the site.
- `timeline.js` sets the clips, their order and when the words appear.
- The words, and a switch to turn the film off, are in the dashboard under **Website content**.
- With the film off, with reduced motion, or if the frames can't load, the classic hero shows.

## First-time setup

1. Create a Supabase project. Copy `.env.example` to `.env` and fill in the URL and publishable key
   (Project Settings → API).
2. Put the database connection string and the owner's email in `.env.local` (never commit it):

       SUPABASE_DB_URL=postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres
       OWNER_EMAIL=you@example.com

3. Run `npm run db:setup`. This creates the tables, security rules and the `media` storage bucket.
   It is safe to run again after updates.
4. Open `/admin/`, choose **Request access** and sign up with the owner email. Confirm the email;
   that account becomes the owner.
5. In the dashboard, click **Import current website**. It uploads the site's photos to cloud
   storage, copies all text into the database and publishes version 1.

Recommended Supabase settings (Authentication):

- **URL configuration**: set the Site URL to your live domain and add `https://<your-domain>/admin/`
  (and `http://localhost:5173/admin/` for development) to the redirect URLs, so confirmation and
  password-reset emails link back to the dashboard.
- Sign-ups can stay on: new accounts have no access until the owner approves them under **Team**.

## No-login mode (temporary)

Running `supabase/no-login.sql` in the Supabase SQL Editor makes `/admin/` open without signing in, with
admin rights (edit, publish, bookings, calendar, media). **Anyone with the link can then do this and see
customer enquiries.** Turn it off at any time, instantly, with:

    update public.app_config set value = 'false' where key = 'open_dashboard';

The login page comes back automatically. Re-running `setup.sql` also removes no-login mode.

## Roles

| Role   | Can do |
| ------ | ------ |
| Owner  | Everything, plus approve team members and change roles |
| Admin  | Publish and restore versions, bookings and enquiries, calendar |
| Editor | Edit website content, venues, offers, settings and media (drafts only); no customer data |

Permissions are enforced by the database (row-level security and checked functions in
`supabase/setup.sql`), not just hidden in the dashboard.

## Code map

- `src/content/defaults.js`: the content document's shape and Found47's original content.
- `src/site/`: loading published/preview content, branding (colours, fonts, SEO), availability.
- `src/components/`: public website sections. Every section reads from the content document.
- `src/admin/`: the dashboard (`pages/` for each screen, `media.jsx` for uploads, cropping and the
  picker, `store.jsx` for the draft, `api.js` for database calls).
- `supabase/setup.sql`: database schema, security rules and storage policies.
- `scripts/db.mjs`: `setup`, `status`, `make-owner <email>`.
- `src/pricing.js`: price rules (Saturday and Sunday count as weekend).

## Motion

- `src/lib/motion.js`: shared easing and entrance animations (Framer Motion).
- `src/lib/scroll.js`: smooth scrolling (Lenis), in-page links, scroll locking.
- The pinned sideways gallery uses GSAP ScrollTrigger, loaded only on screens wider than 860px.
- Everything respects the visitor's reduced-motion setting.
