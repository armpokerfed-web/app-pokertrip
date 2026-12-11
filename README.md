# TRIP Poker Club

A dependency-free static site. Serve the repository root with any static web server
or publish it directly with GitHub Pages; no build step is required.

Player registrations (including phone numbers), tournament results and language
preference are stored in the visitor's browser on that device only. They are not
sent to the club or shared between visitors or devices. Clearing browser data
removes them. Tournament points are entered on the page and summed by player;
removing a registration does not erase that player's past results.

## Tournament director

Without Supabase, the director page requires the included Node.js server (Node
18 or newer), not static hosting. Set the `TD_PASSWORD` environment variable to a strong, unique
password and run `npm start`; open `/td` on the server. No password is included
in the repository. Without the variable, login is disabled. Deploy the server
behind HTTPS and do not publish the `td` directory through a separate static
server, which would bypass the login. Sessions expire after eight hours and are
cleared when the server restarts.

Without Supabase, the TD tournament is stored only in the current browser on the
current device; `/tv/` displays a demo. With Supabase configured as below, TD
and `/tv/` share one tournament; TV polls every three seconds. Tournament data
is separate from the main site's registrations and ratings.
Clearing browser data or resetting the tournament removes it. Register up to 27
players before the first elimination. Seating and balancing are automatic; at
nine remaining players they move to the final table. Staff enter points manually
according to the tournament's scoring rules.

The clock uses 20-minute levels and a 15-minute break after every four levels.
The first blinds are 100/200, 200/400, 300/600 and 400/800. Subsequent levels
continue with 500/1,000, 600/1,200, 800/1,600 and 1,000/2,000, followed by
1,500/3,000, 2,000/4,000, 3,000/6,000 and 4,000/8,000; this progression
continues up to 100,000/200,000. Confirm the later levels and point awards with
the tournament organizer before play.

## Shared tournament on GitHub Pages

1. Create a Supabase project. In Authentication, disable public sign-ups and
   create a director user with an email and strong password. Copy its user UUID
   from the Authentication users page.
2. Run the following in the Supabase SQL editor, replacing the UUID with that
   director user's UUID. This creates one publicly readable tournament and
   permits only that user to update its state:

   ```sql
   create table public.tournament (
     id integer primary key check (id = 1),
     state jsonb not null
   );
   insert into public.tournament values
     (1, '{"stage":0,"remaining":1200,"end":null,"players":[]}'::jsonb);
   alter table public.tournament enable row level security;
   revoke all on public.tournament from anon, authenticated;
   grant select on public.tournament to anon, authenticated;
   grant update (state) on public.tournament to authenticated;
   create policy "Public tournament view" on public.tournament
     for select to anon, authenticated using (true);
   create policy "Director updates tournament" on public.tournament
     for update to authenticated
     using (id = 1 and auth.uid() = 'DIRECTOR-USER-UUID'::uuid)
     with check (id = 1 and auth.uid() = 'DIRECTOR-USER-UUID'::uuid);
   ```

3. Set `url`, `anonKey` (the publishable/anon key, **never** the service role
   key), and `directorEmail` in `supabase-config.js`. These values are public.
   Publish the site over HTTPS. Open `/td/login.html` to sign in with the
   director's Supabase password and `/tv/` on the monitor. On the optional Node
   server, set `TD_PASSWORD` to the same password for its separate login.

Anyone can read the tournament, including player names, seating, eliminations,
and points. Do not enter private information. Supabase row-level security, not
the hidden TD page, protects writes; do not enable anonymous writes or public
sign-ups. Use one director device at a time: simultaneous edits or retrying
offline changes can overwrite one another. Keep the TD page open until its
sync error clears; pending changes are retained on that device for retry.
The TV average assumes every entry, rebuy and add-on adds 20,000 chips. The
clock relies on correctly set device clocks. Choose TV language via `?lang=hy`,
`?lang=ru` or `?lang=en`.
