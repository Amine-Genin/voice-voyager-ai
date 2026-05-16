# Voice Voyager AI

A modern full-stack web application built with **TanStack Start**, **React**, and **Supabase** for an interactive voice-based learning experience.

## Tech Stack

- **Frontend Framework**: [TanStack Start](https://tanstack.com/start/) + React 19
- **Routing**: [TanStack Router](https://tanstack.com/router/)
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI
- **State Management**: TanStack Query (React Query)
- **Backend**: Supabase (PostgreSQL)
- **Deployment**: Cloudflare Workers
- **Package Manager**: Bun
- **Build Tool**: Vite
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **PDF Generation**: jsPDF

## Prerequisites

- **Node.js** 18+ (recommended). `npm` is included with Node.
- **Bun** (optional) — fast JavaScript runtime. Install from https://bun.sh if you prefer `bun` commands.

Install either Node (for `npm`/`yarn`) or Bun depending on your preferred package manager.

## Getting Started

### 1. Install Dependencies

Using npm (recommended):
```powershell
npm install
```

Or using Bun:
```powershell
bun install
```

### 2. Start Development Server

Using npm:
```powershell
npm run dev
```

Using Bun:
```powershell
bun run dev
```

The dev server will print the URL (for example `http://localhost:5173` or another port if 5173 is busy).

### 3. Environment Variables

The `.env` file is pre-configured with Supabase credentials:
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Public API key for authentication
- `GOOGLE_GEMINI_API_KEY` - Gemini API key used by Foxychat

## Available Scripts

Scripts are defined in `package.json` and can be run with `npm run <script>` or `bun run <script>`.

Common scripts:

- `dev` — Start Vite dev server (hot reload).
- `build` — Build for production.
- `build:dev` — Build in development mode.
- `preview` — Preview the production build locally.
- `lint` — Run ESLint.
- `format` — Run Prettier to format code.

## Project Structure

```
src/
├── routes/              # Page components & route definitions
├── components/          # Reusable React components
│   └── ui/             # Radix UI wrapper components
├── hooks/              # Custom React hooks
├── lib/                # Utility functions & helpers
├── integrations/       # External service integrations
│   ├── supabase/       # Supabase client & middleware
│   └── lovable/        # Lovable AI integration
├── styles/             # Global CSS
└── server.ts           # SSR error wrapper
```

## Key Features

- **Authentication**: Integrated with Supabase & Lovable Cloud Auth
- **Speech Integration**: Voice recognition and text-to-speech capabilities
- **User Profiles**: Parent and child user management
- **Learning Games**: Interactive matching and dueling mechanics
- **Progress Tracking**: Real-time progress monitoring
- **Responsive Design**: Mobile-first UI with Tailwind CSS

## Development

### Code Quality

- **ESLint** - Code linting configured with React best practices
- **Prettier** - Code formatting
- **TypeScript** - Full type safety

Run checks before committing (npm or bun):
```powershell
npm run lint
npm run format
# or
bun run lint
bun run format
```

### Hot Module Replacement (HMR)

The dev server includes HMR for instant updates when you save files.

## Building & Deployment

### Production Build
```powershell
npm run build
# or
bun run build
```

The built files will be in the `dist/` directory.

### Cloudflare Workers Deployment

This project is configured for Cloudflare Workers. Deploy using:
```bash
wrangler deploy
```

(Requires Wrangler CLI - see `wrangler.jsonc` for configuration)

## Database

Supabase migrations are located in `supabase/migrations/`. Apply migrations:
```bash
supabase db push
```

## Troubleshooting

### Common issues

- Port already in use: the dev server will try the next available port automatically. To force a port:
```powershell
npm run dev -- --port 3000
# or
bun run dev -- --port 3000
```

- Clear cache & reinstall:
```powershell
rm -rf node_modules
npm install
# or
bun install
```

### JSX / compile errors in routes
If you see a JSX parsing error referencing a route file (for example a mismatched/unterminated tag), check the route component. A recent fix was made to [src/routes/enfant.tsx](src/routes/enfant.tsx) to correct a mismatched `</section>` tag — if you still see issues, open that file and look for unclosed JSX tags.

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make changes and test locally: `bun run dev`
3. Run linter: `bun run lint`
4. Format code: `bun run format`
5. Push and create a pull request

## License

Proprietary - All rights reserved

## Support

For issues or questions, refer to the project documentation or contact the development team.
