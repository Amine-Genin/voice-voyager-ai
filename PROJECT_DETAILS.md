# Voice Voyager AI - Detailed Project Description

## Overview

Voice Voyager AI is a full-stack speech learning application built with TanStack Start, React, Vite, and Supabase. The project focuses on helping children practice pronunciation, breathing, fluency, and voice-based exercises through an interactive and gamified experience.

The application combines browser speech input, AI-assisted analysis, a child-friendly UI, parent monitoring, and Supabase-backed persistence. It is designed to support both self-guided practice for children and progress tracking for parents.

## Main Goals

- Help children improve pronunciation and speech clarity through guided exercises.
- Provide voice-based activities such as repetition, breathing, duels, and companions.
- Track progress with stars, levels, achievements, and session history.
- Let parents monitor progress, link accounts, and review analytics.
- Store user data securely in Supabase with row-level security and authenticated access.

## Technology Stack

### Frontend

- TanStack Start for the app framework and route-based architecture.
- TanStack Router for file-based routing.
- React 19 for UI composition and interaction.
- Tailwind CSS v4 for styling.
- Radix UI for accessible component primitives.
- Recharts for analytics visualizations.
- Lucide React for icons.

### Backend and Data

- Supabase for authentication, database, and server-side data access.
- PostgreSQL tables and enums managed through SQL migrations.
- Supabase RLS policies for user and parent access control.

### Tooling

- Vite for development server and production builds.
- TypeScript for static typing.
- ESLint and Prettier for code quality and formatting.
- Bun support is available, but npm is also fully supported.

## Project Structure

The codebase is organized into a few main areas:

- `src/routes/` contains the application pages and file-based routes.
- `src/components/` contains reusable UI components and layout pieces.
- `src/hooks/` contains data and auth hooks.
- `src/lib/` contains speech logic, progress tracking, session functions, and backend helpers.
- `src/integrations/supabase/` contains Supabase clients, auth middleware, and type helpers.
- `supabase/migrations/` contains the SQL schema and seed data.

## User Flows

### Child Experience

1. A child opens the app and lands on the child dashboard.
2. The dashboard shows the child name, stars, level, and suggested activities.
3. The child can run pronunciation exercises, breathing tasks, duels, or speech companion interactions.
4. Speech is captured in the browser and analyzed for pronunciation quality.
5. Results are saved as sessions, stars are awarded, and the profile is updated.

### Parent Experience

1. A parent logs into the parent dashboard.
2. The parent can link a child account using a code.
3. The dashboard shows child activity totals, average score, and recent sessions.
4. Charts and reports can be generated from stored session data.
5. Parent access is controlled through Supabase policies and the profile relationship.

## Main Pages and Routes

Important routes in the app include:

- `/` - landing page.
- `/enfant` - child dashboard.
- `/jouer` - pronunciation game.
- `/respiration` - breathing exercise.
- `/compagnon` - conversational companion.
- `/duel` - speech duel mode.
- `/sortileges` - spell-based voice activity.
- `/diagnostic` - speech diagnostic page.
- `/parents` - parent dashboard.
- `/parents/auth` - parent authentication.
- `/mon-profil` - user profile page with stars, level, and average score.

## Profile and Progress Model

The app uses a profile-based system stored in Supabase. Each profile can contain:

- display name.
- role (`parent` or `child`).
- child code for linking.
- parent relationship identifier.
- star count.

Stars are used to calculate levels. In the current logic, 10 stars equals 1 level. Progress is displayed in the child dashboard and on the profile page.

## Speech and Exercise Logic

The application includes logic for:

- speech recognition in the browser.
- similarity scoring between target words and spoken words.
- diagnostic analysis of pronunciation issues.
- session recording with score and duration.
- exercise completion tracking.
- recommendation generation based on detected speech issues.

Sessions are used to compute score averages, progress history, and parent analytics.

## Supabase Data Layer

The database schema includes tables for:

- user profiles.
- speech diagnostics.
- exercises.
- exercise progress.
- speech analysis metrics.
- achievements.
- user achievements.
- streaks.
- daily challenges.
- recommended exercises.
- parent-child analytics.

The migrations also define:

- custom enum types for exercise categories, difficulty levels, speech issues, and achievement types.
- indexes for query performance.
- triggers for timestamp updates.
- row-level security policies for protected access.
- seed data for achievements and exercises.

## Authentication and Security

Supabase authentication is used for signed-in sessions and protected routes. The app relies on:

- server functions for authenticated data operations.
- middleware that attaches the Supabase session on the server.
- profile-based access rules.
- RLS policies to ensure users only access their own records or their linked child records.

## Development Workflow

### Install Dependencies

```powershell
npm install
```

### Start Development Server

```powershell
npm run dev
```

### Build Production Bundle

```powershell
npm run build
```

### Preview Production Build

```powershell
npm run preview
```

### Run Tests

```powershell
npm run test
```

If a test script is not defined yet, use the repository's current test tooling or add one before relying on this command.

## Environment Variables

The application expects Supabase configuration in `.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

Keep secrets out of version control and prefer local environment files for development.

## Deployment Notes

The project is configured for Cloudflare Workers deployment. The standard workflow is:

1. Build the app locally.
2. Validate the production preview.
3. Apply Supabase migrations to the remote project.
4. Deploy through Wrangler or the configured Cloudflare workflow.

## Recent Project State

The current implementation includes:

- a child dashboard with gamified activities.
- a parent dashboard with analytics and linking.
- a profile page showing stars, level, average score, and recent sessions.
- a speech diagnostics flow with progress storage.
- production build and preview support.

## Useful Files

- [README.md](README.md)
- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md)
- [BACKEND_DELIVERABLES.md](BACKEND_DELIVERABLES.md)
- [supabase/migrations/20260514180000_speech_diagnostics_and_exercises.sql](supabase/migrations/20260514180000_speech_diagnostics_and_exercises.sql)
- [src/routes/enfant.tsx](src/routes/enfant.tsx)
- [src/routes/parents.tsx](src/routes/parents.tsx)
- [src/routes/mon-profil.tsx](src/routes/mon-profil.tsx)
