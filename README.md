# Firefighter Fitness Tracker

A mobile-friendly web app for firefighter candidates to log a **two-mile run, push-ups in two minutes, pull-ups and plank hold**, set personal targets, track progress on charts, and get a rules-based **training focus** suggestion.

> This is a personal training organizer. Targets are user-chosen and are not an official hiring standard, and results are not a CPAT score.

MIS 325 project by Evan Weisheyer.

## Features

- **Sign in / create account** (Supabase Auth, email + password)
- **Profile & goals**: display name and a target for each exercise, with input checks (positive values, `mm:ss` for times)
- **Log results**: exercise, date, score, optional notes
- **Other workouts**: choose "Other…" and type what you did (swim, stair climb, hose drag…), optionally with a time, reps or miles
- **Workout calendar**: a month view on the dashboard where each day is filled with the color of the workouts done that day (split colors for several types); tap a day to see what you did
- **Forgot / change password**: emailed reset link, plus "Change password" on the Goals page
- **Install as a phone app**: web app manifest and icons, with an "Add to home screen" prompt on the dashboard
- **Streaks**: weekly workout streak, this week's workouts and best streak on the dashboard
- **History**: filter by exercise, edit typos, delete duplicates, personal bests marked
- **Dashboard**: latest score, personal best, target, progress bar, improvement since the first entry and a chart per exercise. Lower run times count as better; for the others, higher is better.
- **Training focus**: finds the below-target exercise with the biggest percentage gap and shows a prewritten general workout idea. If an exercise has no result yet, it asks you to log one rather than guessing.
- **Demo mode**: when no Supabase keys are configured, the app runs on browser storage with optional sample data.

## Tech stack

Next.js (App Router) + React 19 · Recharts · Supabase (Postgres + Auth + Row Level Security) · hosted on Vercel

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a `.env.local` file it starts in demo mode.

## Connect Supabase (saves data to real accounts)

1. Create a free project at https://supabase.com.
2. In the project, open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the `profiles`, `goals` and `results` tables with Row Level Security so each user only sees their own data.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Copy `.env.example` to `.env.local` and paste them in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. Restart `npm run dev`. The sign-in screen now shows email/password sign-in.

(Optional: in **Authentication → Providers → Email**, turn off "Confirm email" so test accounts can sign in immediately.)

## Deploy to Vercel

1. Import the GitHub repository in Vercel (Vercel detects **Next.js** automatically; keep the default build settings).
2. Under **Settings → Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
3. In Supabase, **Authentication → URL Configuration**, set the Site URL to your Vercel URL.

## Project structure

```
src/
  app/                    Next.js routes: / (dashboard), /log, /history, /goals, root layout
  components/AppShell.jsx data provider, sign-in gate, navigation
  components/             ResultForm, ExerciseChart
  views/                  AuthPage, Dashboard, LogResult, History, Goals
  lib/exercises.js        exercise definitions, formatting, stats, training-focus rules
  lib/api.js              Supabase data access + demo (localStorage) mode
supabase/schema.sql       database tables and security policies
```
