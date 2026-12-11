# Habitizer

A fast, lightweight habit tracker built with **pure React**, **pure CSS**, **inline SVG charts/icons**, and **Supabase** (no Tailwind CSS, no TypeScript, no external UI/chart libraries).

---

## Key Features

- **Monthly Matrix**: Full-month grid grouped by weeks with 3-state daily checkboxes (`✓` Done → `✕` Missed → Empty), no vertical scrolling needed for up to ~12 habits, and a 3-line corner hover menu (`Move Up`, `Move Down`, `Edit`, `Delete`).
- **Weekly Focus View**: 7-day board with row progress bars, streak counters, completion ring, trend curve, and velocity bars.
- **Daily Tracker**: Simple daily task list with filter pills (`All`, `Pending`, `Done`), `Complete All`, donut pie summaries, and 7/14-day progress bars.
- **Quick Calendar Picker**: Interactive navbar calendar to jump across dates, weeks, or months in one click.
- **Profile Analytics**: Habit rings, 14-day output pulse, and 28-day consistency stats.
- **Supabase Auth**: Email/Password sign in & sign up plus Google OAuth with user-scoped Row Level Security (`habits` & `habit_logs`).

---

## How It Works (Flowcharts)

### App Navigation Flow

```mermaid
flowchart LR
    U["User Opens App"] --> A{"Signed In?"}
    A -- "No" --> L["Login / Sign Up Page"]
    L -- "Email or Google Auth" --> D["Dashboard"]
    A -- "Yes" --> D
    D --> M["Monthly Matrix"]
    D --> W["Weekly Focus"]
    D --> DY["Daily Tasks"]
    D --> C["Quick Calendar Picker"]
    D --> P["Profile Stats"]
```

### 3-State Habit Check Cycle (Monthly & Weekly)

```mermaid
flowchart LR
    E["Unmarked (No Log)"] -- "Click 1" --> DONE["Completed (✓ / completed: true)"]
    DONE -- "Click 2" --> MISS["Missed (✕ / completed: false)"]
    MISS -- "Click 3" --> E
```

### System Architecture

```mermaid
flowchart TD
    UI["React 18 + Vite UI (Pure CSS & SVG)"] --> AUTH["Supabase Auth (Email / Google)"]
    UI --> DB["Supabase Postgres"]
    DB --> T1["habits (id, user_id, name, color, tracker_type, description)"]
    DB --> T2["habit_logs (id, habit_id, user_id, date, completed)"]
```

---

## Project Structure

```text
habit-tracker-react/
├── index.html                  # App entry HTML & page title
├── package.json                # Dependencies (React, Router, date-fns, Supabase)
├── vite.config.js              # Vite config (port 5173)
├── vercel.json                 # SPA rewrite rules for Vercel
├── .env.example                # Environment variable template
├── supabase/
│   └── schema.sql              # Postgres tables & RLS policies
└── src/
    ├── App.jsx                 # Routes (/login, /dashboard, /profile, /auth/callback)
    ├── main.jsx                # React mount
    ├── context/
    │   ├── AuthContext.jsx     # Session state & Sign In / Sign Up / Google OAuth
    │   └── AppNavContext.jsx   # Shared Monthly / Weekly / Daily view & selected date
    ├── lib/
    │   └── supabase.js         # Supabase client setup
    ├── pages/
    │   ├── LoginPage.jsx       # Login & Create Account page
    │   ├── DashboardPage.jsx   # Monthly & Weekly matrix + analytics
    │   └── ProfilePage.jsx     # Profile overview & long-term stats
    ├── components/
    │   ├── Navbar.jsx          # Top bar + Quick Calendar popover
    │   ├── DailyTracker.jsx    # Daily habits & charts
    │   ├── HabitModal.jsx      # Add / Edit / Delete modal
    │   ├── BrandLogo.jsx       # Custom SVG logo
    │   └── Icons.jsx           # Custom inline SVG icons
    └── styles/                 # Pure CSS modules per view
```

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Supabase environment variables**
   Copy `.env.example` to `.env` and add your Supabase project keys:
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Set up database (first time only)**
   Run the SQL inside `supabase/schema.sql` in your **Supabase Dashboard → SQL Editor**.

4. **Start the dev server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## Git & Vercel Deployment

1. **Initialize Git inside `habit-tracker-react` and push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial Habitizer React app"
   ```
   *(`.gitignore` already excludes `node_modules`, `dist`, and `.env`.)*

2. **Deploy on Vercel**
   - Import the new repository (or point Vercel Root Directory to `habit-tracker-react`).
   - Framework Preset: **Vite** (`npm run build`, output directory: `dist`).
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Vercel → Settings → Environment Variables**.
   - In **Supabase → Authentication → URL Configuration**, set **Site URL** to your Vercel domain and add both your Vercel URL and `http://localhost:5173/**` under **Redirect URLs** for Google OAuth.
