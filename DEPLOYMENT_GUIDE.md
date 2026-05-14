# Voice Voyager AI - Deployment & Implementation Guide

## Prerequisites

- Node.js 18+ or Bun runtime
- Supabase account and project
- Cloudflare account (for Workers deployment)
- Git for version control
- PostgreSQL (for local Supabase development)

## Environment Setup

### 1. Supabase Configuration

#### Create Supabase Project:
```bash
npm install -g supabase
supabase projects create --name "voice-voyager-ai"
```

#### Apply Database Migrations:
```bash
cd voice-voyager-ai
supabase db push

# Verify migrations applied
supabase db remote diff
```

#### Enable Extensions:
```sql
-- Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";  -- Optional: for ML features
```

#### Configure Row-Level Security:
All tables already have RLS policies defined in migrations. Verify they're enabled:

```sql
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

### 2. Environment Variables

Create `.env` file:
```bash
# Supabase
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ADMIN_KEY="your-admin-key"

# Lovable Auth
LOVABLE_CLIENT_ID="your-client-id"
LOVABLE_CLIENT_SECRET="your-client-secret"

# Cloudflare Workers
CLOUDFLARE_API_TOKEN="your-token"
CLOUDFLARE_ACCOUNT_ID="your-account-id"
```

### 3. Local Development

#### Start Development Server:
```bash
bun install
bun run dev
```

The application will be available at `http://localhost:5173`

#### Local Supabase (Optional):
```bash
# Start local Supabase
supabase start

# Create local .env with local credentials
# Supabase provides credentials after starting
```

## API Implementation Checklist

### ✅ Database Layer
- [x] Speech diagnostics table
- [x] Exercises library table
- [x] Exercise progress tracking
- [x] Speech analysis metrics
- [x] Achievements system
- [x] User achievements junction
- [x] Streaks table
- [x] Daily challenges
- [x] Recommendations table
- [x] Parent analytics views

### ✅ Business Logic Layer
- [x] Speech analysis algorithms
  - [x] Rhotacism detection
  - [x] Sigmatism detection
  - [x] Lambdacism detection
  - [x] Stuttering detection
  - [x] Fluency scoring
  - [x] Clarity scoring
- [x] Diagnostic analysis handler
- [x] Exercise submission handler
- [x] Achievement awarding system
- [x] Streak management
- [x] Recommendation generation
- [x] Progress tracking
- [x] Parent analytics aggregation

### ⏳ API Endpoint Implementation

#### Core Endpoints:

**Diagnostics:**
```typescript
// POST /api/diagnostic/analyze
export async function analyzeDiagnostic(request: DiagnosticAnalysisRequest)
```

**Exercises:**
```typescript
// GET /api/exercises
// POST /api/exercise/submit
// GET /api/exercise/:exerciseId/progress
```

**Progress & Recommendations:**
```typescript
// GET /api/profile/:userId/progress
// GET /api/profile/:userId/recommended-exercises
```

**Achievements:**
```typescript
// GET /api/profile/:userId/achievements
// GET /api/daily-challenges
```

**Parent Dashboard:**
```typescript
// GET /api/parent/child/:childCode
// GET /api/parent/child/:childCode/report
```

#### Implementation Steps:

1. **Create Server Functions:**
   Location: `src/lib/ai-gateway-backend.ts` ✅

2. **Create API Routes (TanStack Start):**
   ```typescript
   // Create in src/routes/api/ directory
   // api.diagnostic.ts
   // api.exercise.ts
   // api.achievements.ts
   // api.parent.ts
   ```

3. **Add Error Handling:**
   - Input validation
   - Authentication checks
   - Rate limiting
   - Error logging

4. **Add Tests:**
   - Unit tests for speech analysis
   - Integration tests for API endpoints
   - Database transaction tests

### ⏳ Frontend Integration

#### Diagnostic Page Updates:
```typescript
// In src/routes/diagnostic.tsx
import { analyzeDiagnostic } from "@/lib/ai-gateway-backend";

// On completion:
const result = await analyzeDiagnostic({
  userId: currentUser.id,
  testResults: results
});

if (result.success) {
  // Store in localStorage or context
  localStorage.setItem('diagnosticResults', JSON.stringify(result.summary));
  // Redirect to enfant page
  navigate({ to: '/enfant' });
}
```

#### Exercise Pages Updates:
```typescript
// In src/routes/jouer.tsx (and other exercise pages)
import { submitExerciseCompletion } from "@/lib/ai-gateway-backend";

// On exercise completion:
const feedback = await submitExerciseCompletion({
  userId: currentUser.id,
  exerciseId: exerciseId,
  spokenText: transcription,
  targetText: targetSentence,
  duration: recordingDuration
});

// Display feedback and next steps
```

#### Parent Dashboard:
```typescript
// Create new page: src/routes/parents.dashboard.tsx
import { getParentChildAnalytics } from "@/lib/ai-gateway-backend";

// Fetch child progress:
const analytics = await getParentChildAnalytics(parentId, childId);
```

## Database Initialization

### 1. Run Migrations:
```bash
supabase db push
```

### 2. Seed Exercises Library:
Already included in migration. Verify:
```sql
SELECT COUNT(*) as exercise_count FROM exercises;
-- Should return: 6
```

### 3. Seed Achievements:
Already included in migration. Verify:
```sql
SELECT COUNT(*) as achievement_count FROM achievements;
-- Should return: 10
```

## Testing

### Unit Tests (Speech Analysis):

Create `src/lib/__tests__/speech-analysis.test.ts`:

```typescript
import { calculateSimilarity, analyzeSpeech } from "@/lib/speech-analysis";
import { describe, it, expect } from "bun:test";

describe("Speech Analysis", () => {
  it("should calculate similarity correctly", () => {
    const score = calculateSimilarity("hello", "hello");
    expect(score).toBe(1);
  });

  it("should detect rhotacism", () => {
    const result = analyzeSpeech("la", "ra", 1.0);
    expect(result.problems.rhotacism).toBeGreaterThan(30);
  });

  it("should score clarity correctly", () => {
    const result = analyzeSpeech("bonjour", "bonjour", 1.5);
    expect(result.problems.clarity).toBeGreaterThan(90);
  });
});
```

Run tests:
```bash
bun test
```

### Integration Tests:

Create `src/lib/__tests__/api-gateway.test.ts`:

```typescript
import { analyzeDiagnostic } from "@/lib/ai-gateway-backend";
import { describe, it, expect, beforeAll } from "bun:test";
import { supabase } from "@/integrations/supabase/client";

describe("API Gateway", () => {
  let testUserId: string;

  beforeAll(async () => {
    // Create test user
    const { data } = await supabase.auth.signUpWithPassword({
      email: "test@example.com",
      password: "testpass123"
    });
    testUserId = data.user?.id || "";
  });

  it("should analyze diagnostic correctly", async () => {
    const result = await analyzeDiagnostic({
      userId: testUserId,
      testResults: [
        {
          sentence: "Bonjour",
          spokenText: "Bonjour",
          similarity: 0.95,
          duration: 1.2
        }
      ]
    });

    expect(result.success).toBe(true);
    expect(result.diagnosticId).toBeDefined();
    expect(result.summary?.averageClarity).toBeGreaterThan(80);
  });
});
```

Run integration tests:
```bash
bun test --integration
```

## Deployment

### Deployment Options

#### Option 1: Vercel (Recommended for SSR)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel deploy --prod
```

#### Option 2: Cloudflare Pages (with Workers)
```bash
# Install Wrangler
npm i -g wrangler

# Deploy
wrangler deploy
```

#### Option 3: Self-Hosted (Docker)
Create `Dockerfile`:
```dockerfile
FROM oven/bun:latest

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

ENV NODE_ENV=production
EXPOSE 3000

CMD ["bun", "run", "build && bun", "start"]
```

Build and run:
```bash
docker build -t voice-voyager-ai .
docker run -p 3000:3000 voice-voyager-ai
```

### Pre-Deployment Checklist

#### Code Quality:
```bash
bun run lint
bun run format
bun run build
```

#### Environment Variables:
- [ ] All `.env` variables set in production
- [ ] Database credentials secure
- [ ] API keys rotated
- [ ] CORS origins configured

#### Database:
- [ ] All migrations applied
- [ ] Backups configured
- [ ] RLS policies verified
- [ ] Indexes optimized

#### Security:
- [ ] HTTPS enabled
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation working
- [ ] No secrets in code

#### Monitoring:
- [ ] Error logging configured
- [ ] Performance monitoring enabled
- [ ] Uptime monitoring set
- [ ] Alert thresholds defined

### Post-Deployment

#### Monitor Performance:
```bash
# View logs
supabase functions logs

# View metrics
# Dashboard: https://app.supabase.com/project/[ID]/logs
```

#### Verify Functionality:
- Test diagnostic submission
- Test exercise completion
- Verify recommendations generated
- Check parent dashboard

#### Database Maintenance:
```sql
-- Optimize indexes
REINDEX CONCURRENT;

-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Monitoring & Maintenance

### Daily Tasks:
- [ ] Monitor error logs
- [ ] Check database size
- [ ] Verify backups

### Weekly Tasks:
- [ ] Review performance metrics
- [ ] Check RLS audit logs
- [ ] Analyze user engagement

### Monthly Tasks:
- [ ] Generate performance reports
- [ ] Update dependencies
- [ ] Review security logs
- [ ] Backup database

### Quarterly Tasks:
- [ ] Full security audit
- [ ] Performance optimization
- [ ] Capacity planning
- [ ] Update documentation

## Troubleshooting

### Common Issues

**Issue**: Diagnostics not being saved
```typescript
// Check RLS policy
SELECT * FROM pg_policies 
WHERE tablename = 'speech_diagnostics';

// Verify user authentication
SELECT auth.uid(); -- Should return user ID
```

**Issue**: Recommendations not generating
```sql
-- Check recommended_exercises table
SELECT COUNT(*) FROM recommended_exercises WHERE user_id = $1;

-- Verify exercise-issue mapping
SELECT id, target_issues FROM exercises;
```

**Issue**: Achievements not unlocking
```sql
-- Check achievement criteria
SELECT code, criteria FROM achievements;

-- Check user achievements
SELECT * FROM user_achievements WHERE user_id = $1;
```

## Database Backup Strategy

### Automated Backups:
Supabase provides daily backups by default.

### Manual Backup:
```bash
# Backup to file
pg_dump \
  --host=[HOST] \
  --port=5432 \
  --username=[USER] \
  --password \
  --database=[DB] > backup.sql
```

### Restore from Backup:
```bash
psql \
  --host=[HOST] \
  --port=5432 \
  --username=[USER] \
  --database=[DB] < backup.sql
```

## Performance Optimization Tips

1. **Database**: Add indexes on frequently queried columns
2. **API**: Implement response caching
3. **Frontend**: Lazy load components and recommendations
4. **Speech Analysis**: Cache results per user session
5. **Images**: Optimize and serve via CDN

## Security Best Practices

1. Keep dependencies updated
2. Rotate API keys regularly
3. Monitor RLS policies for effectiveness
4. Implement rate limiting
5. Log and audit database changes
6. Use environment variables for secrets
7. Implement CSRF protection
8. Validate all user inputs
9. Use HTTPS everywhere
10. Regular security audits

---

**Document Version**: 1.0
**Last Updated**: May 14, 2026
