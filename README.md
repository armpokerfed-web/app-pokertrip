# TRIP Poker Club

A dependency-free static site. Serve the repository root with any static web server
or publish it directly with GitHub Pages; no build step is required.

Registrations and the current tournament are shared through Supabase. The public
list shows names, not phone numbers; the director can see and delete registrations.
The public rating displays points entered by the director for the current tournament.
Language preferences remain in the browser.

## Tournament director

If using the included Node.js server (Node
18 or newer), set the `TD_PASSWORD` environment variable to a strong, unique
password and run `npm start`; open `/td` on the server. No password is included
in the repository. Without the variable, login is disabled. Deploy the server
behind HTTPS and do not publish the `td` directory through a separate static
server, which would bypass the login. Sessions expire after eight hours and are
cleared when the server restarts.

Configure Supabase as below before using the site. No demo or local-only
tournament is used when the connection is unavailable. TD and `/tv/` share one
tournament; TV polls every three seconds. The director can seat registered
players without copying their phone numbers into the public tournament. Register up to 27
players before the first elimination. Seating and balancing are automatic; at
nine remaining players they move to the final table. Staff enter points manually
according to the tournament's scoring rules.

The clock uses 20-minute levels and a 15-minute break after every four levels.
The first blinds are 100/200, 200/400, 300/600 and 400/800. Subsequent levels
continue with 500/1,000, 600/1,200, 800/1,600 and 1,000/2,000, followed by
1,500/3,000, 2,000/4,000, 3,000/6,000 and 4,000/8,000; this progression
continues up to 100,000/200,000. Confirm the later levels and point awards with
the tournament organizer before play.

## Supabase setup

For the configuration file and where to find the public credentials, see
[SUPABASE-SETUP.md](SUPABASE-SETUP.md).

1. Create a Supabase project. In Authentication, disable public sign-ups and
   create a director user with an email and strong password. Copy its user UUID
   from the Authentication users page.
2. The app expects the existing `trip_players` table to have `id` (a generated
   primary key), `name`, `phone`, and `created_at` (defaulting to the current
   timestamp) columns, and `trip_tournament` to have
   `id` and `state` (jsonb) columns. Verify those columns and any existing data
   and dependencies before applying the following. Replace the UUID with the
   director user's UUID. Remove any existing permissive policies and grants on
   both tables first, including column-level and inherited role grants:
   PostgreSQL policies combine with OR and can otherwise expose phone numbers
   or permit unauthorized writes.

   If `trip_tournament` exists without a `state` column, back up its data and
   add the column before applying the policies:

   ```sql
   alter table public.trip_tournament add column if not exists state jsonb;
   ```

   The app uses `state`, not legacy timer or table columns. If row 1 already
   exists with a null `state`, migrate its tournament data into the JSON format
   below, or initialize an empty tournament only after confirming the old data
   is no longer needed:

   ```sql
   update public.trip_tournament
     set state = '{"stage":0,"remaining":1200,"end":null,"players":[]}'::jsonb
     where id = 1 and state is null;
   ```

   ```sql
   alter table public.trip_players enable row level security;
   alter table public.trip_tournament enable row level security;
   revoke all on public.trip_players, public.trip_tournament from public, anon, authenticated;
   grant insert (name, phone) on public.trip_players to anon, authenticated;
   grant select (name, created_at) on public.trip_players to anon;
   grant select, delete on public.trip_players to authenticated;
   create policy "Public registration" on public.trip_players
     for insert to anon, authenticated with check (true);
   create policy "Public reads registration names" on public.trip_players
     for select to anon using (true);
   create policy "Director reads registrations" on public.trip_players
     for select to authenticated using (auth.uid() = 'DIRECTOR-USER-UUID'::uuid);
   create policy "Director deletes registrations" on public.trip_players
     for delete to authenticated using (auth.uid() = 'DIRECTOR-USER-UUID'::uuid);

   insert into public.trip_tournament (id, state) values
     (1, '{"stage":0,"remaining":1200,"end":null,"players":[]}'::jsonb)
     on conflict (id) do nothing;
   grant select on public.trip_tournament to anon, authenticated;
   grant update (state) on public.trip_tournament to authenticated;
   create policy "Public tournament view" on public.trip_tournament
     for select to anon, authenticated using (true);
   create policy "Director updates tournament" on public.trip_tournament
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
and points. Do not enter private information in tournament names or state.
Test the policies and column grants with anonymous and non-director credentials before
deployment, including attempts to read phone numbers and modify either table.
Supabase row-level security and column permissions, not
the hidden TD page, protect private access and writes; allow anonymous inserts
only for registrations and disable public sign-ups. Use one director device at a time: simultaneous edits or retrying
offline changes can overwrite one another. Keep the TD page open until its
sync error clears; pending changes are retained on that device for retry.
The TV average assumes every entry, rebuy and add-on adds 20,000 chips. The
clock relies on correctly set device clocks. Choose TV language via `?lang=hy`,
`?lang=ru` or `?lang=en`.
