# TRIP Poker Club

A dependency-free static site. Serve the repository root with any static web server
or publish it directly with GitHub Pages; no build step is required. To run the
included Node.js server (Node 18 or newer), use `npm start`.

Registrations and the tournament are shared through Supabase. Configure the
project as described in [SUPABASE-SETUP.md](SUPABASE-SETUP.md).

## Tournament director and TV

Open `/td/` and set a TD password on the first visit. A salted password verifier
is stored only in that browser's localStorage; subsequent visits require the same password. Logging
out locks the page, while clearing browser storage removes the password. Open
`/tv/` on the monitor; it polls tournament row `id = 1` every three seconds.
Choose TV language via `?lang=hy`, `?lang=ru` or `?lang=en`.

TD can change the `level`, `timer_seconds`, `status`, and `is_break` columns.
Start and pause save the status to Supabase. The TD page must remain open to
advance and save the timer; if it closes, the last saved value remains until a
TD page is opened again. Levels advance automatically after 20 minutes, with a
15-minute break after level 4. TV polls the saved value every three seconds and shows
the first four levels' blinds. TV and TD also poll the registered players every
three seconds. Every player starts with 20,000 chips; each rebuy and add-on adds
20,000. TV divides the total by the number of players remaining.

The director signs in with the configured Supabase Auth account and its password
(the same password is also checked by the existing browser-local lock). Rebuy,
add-on and elimination actions are saved immediately. Eliminations assign places
and add points to the cumulative rating; the last remaining player receives first
place. Finish is available once exactly one player remains. Confirming it shows
the top five on TV; New Tournament clears the current results and restores the
clock and level, but retains registered players and their cumulative ratings.
Registration closes after the first elimination (or finish) and reopens for the
next tournament, so late registrations cannot duplicate places.

**The local password is not server-side authentication.** Anyone with access
to the public Supabase key and update permissions can bypass it. The tournament
row is publicly readable, and enabling anonymous updates lets anyone modify it.
Do not store private information in that row. Review database permissions and
row-level security before deployment; never expose registration phone numbers.
Use one director device at a time to avoid conflicting updates.

## Supabase setup

Set `url` and the publishable/anon `anonKey` in `supabase-config.js`; never use
a secret or service-role key. Ensure `trip_tournament` row `id = 1` exists and
that the public role can select it. TD updates require the public role to have
UPDATE permissions and an applicable row-level security policy for that row.
Run the SQL in [tournament-setup.sql](tournament-setup.sql) in the Supabase SQL
editor after replacing `DIRECTOR_EMAIL` with the dedicated director account's
email. Set that same email as `directorEmail` in `supabase-config.js`. Create
the account in Supabase Auth first. The SQL adds player result columns, a
finished flag, a public phone-free snapshot, and director-only atomic actions.
Re-run it when upgrading an existing deployment. It revokes direct player
updates and restricts tournament updates to the existing timer columns. Review
and remove any pre-existing column-level UPDATE grants or alternate
policies/functions that would permit changing results. Existing
`trip_players` permissions must separately allow public registration and name
reads without exposing phone numbers. Test all permissions before deployment.
The SQL assumes `trip_players` has `id`, `name`, `phone`, and `created_at`.
Do not delete player rows if their cumulative ratings need to be retained.
The tournament row must also have a boolean `is_break` column (default `false`)
for the break transition; add it in Supabase before using the timer if needed.
For example, run `ALTER TABLE public.trip_tournament ADD COLUMN IF NOT EXISTS
is_break boolean NOT NULL DEFAULT false;` in the Supabase SQL editor.
