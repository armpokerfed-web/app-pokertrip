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
add-on and elimination actions are saved immediately. Eliminations assign places;
finish assigns the remaining places in registration-list order and saves points
for the top five. Confirming finish shows those places on TV. New Tournament
restores the clock, level and player participation, retaining player points.
Do not register players after eliminations begin, as this can duplicate places.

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
Set the dedicated director account's email as `directorEmail` in
`supabase-config.js` and create the account in Supabase Auth. The shared player
query reads `id`, `name`, `rebuy_count`, `addon_count`, `is_eliminated`, `place`
and `points`, ordered by `created_at`, without requesting phone numbers. The
director needs UPDATE permissions and row-level security policies for those
result columns; review existing grants and policies without exposing phone
numbers. If no director email is configured, player updates use the public role
and require its permissions instead. Test all permissions before deployment.
The tournament `status` column must allow `running`, `paused`, and `finished`;
`finished` marks the final results. The old `tournament-setup.sql` describes
the superseded RPC-based implementation and should not be run for this version.
Use one director device at a time: direct player updates are not atomic.
The tournament row must also have a boolean `is_break` column (default `false`)
for the break transition; add it in Supabase before using the timer if needed.
For example, run `ALTER TABLE public.trip_tournament ADD COLUMN IF NOT EXISTS
is_break boolean NOT NULL DEFAULT false;` in the Supabase SQL editor.
