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

- **Bun** - Fast JavaScript runtime (install from [bun.sh](https://bun.sh))
- Node.js 18+ (optional, if using npm/yarn instead of Bun)

## Getting Started

### 1. Install Dependencies
```bash
bun install
```

### 2. Start Development Server
```bash
bun run dev
```

The application will be available at `http://localhost:5173` (or the port shown in your terminal).

### 3. Environment Variables

The `.env` file is pre-configured with Supabase credentials:
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Public API key for authentication

## Available Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start development server with hot reload |
| `bun run build` | Build for production |
| `bun run build:dev` | Build in development mode |
| `bun run preview` | Preview production build locally |
| `bun run lint` | Run ESLint to check code quality |
| `bun run format` | Format code with Prettier |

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

Run checks before committing:
```bash
bun run lint
bun run format
```

### Hot Module Replacement (HMR)

The dev server includes HMR for instant updates when you save files.

## Building & Deployment

### Production Build
```bash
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

### Bun Installation Issues
If `winget` installation fails, try:
```powershell
npm install -g bun
# OR
irm https://bun.sh/install.ps1 | iex
```

### Port Already in Use
```bash
bun run dev --port 3000  # Use a different port
```

### Clear Cache & Reinstall
```bash
rm -r node_modules
bun install
```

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
