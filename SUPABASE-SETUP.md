# Supabase setup

1. In your Supabase project's Connect dialog or project settings, copy the
   Project URL and the publishable key (or legacy `anon` key).
2. In `supabase-config.js`, set `url` and `anonKey` to those values.
3. Ensure tournament row `id = 1` exists and configure permissions as described
   in [README.md](README.md#supabase-setup). Test anonymous registration and
   tournament reads and updates, and confirm phone numbers cannot be read
   anonymously before deploying.

This configuration is public to every visitor. Never put a secret/service_role
key, database password, or director password in it. The browser-local TD
password does not protect the database or replace row-level security.
