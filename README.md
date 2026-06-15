# Clinic Management System Malaysia

Production-minded MVP for a single private GP clinic in Malaysia.

## Stack

- React, TypeScript, Vite, Tailwind CSS
- Supabase Auth, PostgreSQL, Row Level Security
- Vercel-ready frontend

## Local setup

1. Copy `.env.example` to `.env`.
2. Add Supabase URL and anon key.
3. Run the SQL in `supabase/migrations/001_clinic_schema.sql`.
4. Install dependencies with `npm install`.
5. Start with `npm run dev`.

## Auth note

Supabase Auth signs users in with email/password. This MVP supports clinic username + PIN by mapping the login username to a synthetic email: `username@clinic.local`, with the PIN as the password. Create matching Auth users and `user_profiles` rows.
