# Supabase setup

1. In your Supabase project's Connect dialog or project settings, copy the
   Project URL and the publishable key (or legacy `anon` key).
2. In `supabase-config.js`, set `url` and `anonKey` to those values. Set
   `directorEmail` to the director's Supabase Auth email to enable TD login.
3. Configure the `trip_players` and `trip_tournament` tables, column grants and
   row-level security policies as described in [README.md](README.md#supabase-setup).
   Ensure tournament row `id = 1` exists. Test anonymous registration and
   tournament reads, and confirm phone numbers cannot be read anonymously
   before deploying the updated files to GitHub Pages.

This configuration is public to every visitor. Never put a secret/service_role
key, database password, or director password in it. The publishable key is not
a substitute for database permissions and row-level security.
