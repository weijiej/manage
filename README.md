# Management

A personal student life management app. Track classes, assignments, exams, notes, teachers, organizations, and events — all in one place.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui (new-york style, neutral base)
- **Database / Auth:** Supabase
- **Deployment:** Vercel
- **Icons:** lucide-react
- **Date utilities:** date-fns

## Features

- **Dashboard** — greeting, stats (classes, due this week, upcoming exams, events this week), and a week-view calendar of today's schedule
- **Semesters** — create and manage semesters with date ranges; classes are linked to a semester
- **Classes** — color-coded class cards with schedule builder (multi-day time slots), teacher assignment, and semester assignment
- **Assignments** — grouped by Overdue / Today / Upcoming / No Date / Completed; mark complete with optional grade; filter by class
- **Exams** — same structure as assignments with exam date, location, and grade tracking
- **Notes** — (in progress)
- **Teachers** — contact info, office hours management
- **Organizations** — clubs, companies, teams, and more; color-coded with event count
- **Events** — one-time events linked to an org or standalone; mark as attended; grouped by Today / Upcoming / Past / No Date / Attended
- **Schedule (Week View)** — interactive week calendar showing class blocks, timed exams, assignment due dates, and org events; Google Calendar-style filter panel to show/hide by class, exam, assignment, org, or standalone events

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Setup

Run the SQL in `schema.sql` against your Supabase project (SQL Editor). Also set up the `handle_new_user` trigger to auto-insert into `profiles` on signup:

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

### Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
app/
  (auth)/          → /login, /signup
  (app)/
    dashboard/     → stats + week calendar
    semesters/     → semester CRUD
    classes/       → class CRUD + detail page
    assignments/   → assignment CRUD + status grouping
    exams/         → exam CRUD + status grouping
    notes/         → (in progress)
    teachers/      → teacher CRUD + office hours
    organizations/ → organization CRUD + detail page
    events/        → event CRUD + attended tracking
    schedule/      → week-view calendar with filter panel
components/
  sidebar.tsx      → navigation sidebar
  ui/              → shadcn components
lib/
  types.ts         → TypeScript types for all DB tables
  supabase/        → Supabase client (browser + server)
proxy.ts           → session refresh + auth route guards
schema.sql         → DB schema reference
```

## Deploying

The easiest way to deploy is [Vercel](https://vercel.com). Add the two environment variables in your Vercel project settings and connect the repository.
