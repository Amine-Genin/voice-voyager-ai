# Voice Voyager AI - Backend Architecture & Implementation Guide

## Project Structure

```
voice-voyager-ai/
├── src/
│   ├── lib/
│   │   ├── speech-analysis.ts          # Speech problem detection algorithms
│   │   ├── ai-gateway-backend.ts       # API handlers & business logic
│   │   ├── speech.ts                   # Web Speech API utilities
│   │   ├── utils.ts                    # General utilities
│   │   └── ...
│   ├── routes/
│   │   ├── diagnostic.tsx              # Diagnostic UI page
│   │   ├── enfant.tsx                  # Child dashboard
│   │   └── ...
│   ├── components/
│   ├── hooks/
│   └── integrations/
│       └── supabase/
│           ├── client.ts               # Supabase client for browser
│           ├── client.server.ts        # Supabase client for server
│           └── auth-middleware.ts
├── supabase/
│   ├── migrations/
│   │   ├── 20260514175131_*.sql       # Initial schema
│   │   ├── 20260514175200_*.sql       # Auth & matches
│   │   └── 20260514180000_*.sql       # Diagnostics, exercises, achievements
│   └── config.toml
├── API_DOCUMENTATION.md                # API endpoint reference
└── BACKEND_ARCHITECTURE.md             # This file
```

## Core Components

### 1. Speech Analysis Engine (`src/lib/speech-analysis.ts`)

The speech analysis engine is the heart of the platform. It performs:

#### Problem Detection:
- **Rhotacism** (/r/ sound): Detects missing or misplaced R sounds, common substitutions (r→w)
- **Sigmatism** (/s/ sound): Detects S/Z sound issues, interdental lisp (s→th)
- **Lambdacism** (/l/ sound): Detects L sound issues, lateral lisp (l→w)
- **Stuttering**: Detects repetitions, prolongations, unusual speech patterns
- **Articulation**: Measures overall pronunciation accuracy via similarity scoring
- **Fluency**: Calculates words-per-minute against normal speech rate (150-180 wpm)
- **Clarity**: Composite score of all above factors

#### Key Functions:
```typescript
analyzeSpeech(spoken, target, duration) → SpeechAnalysisResult
aggregateDiagnosticResults(results) → DiagnosticSummary
calculateSimilarity(actual, expected) → number (0-1)
```

#### Scoring System:
- All problem scores: 0-100
- 0 = No problem detected
- 30+ = Threshold for recommendation
- 50+ = Moderate issue requiring targeted exercises
- 70+ = Severe issue requiring intensive practice

### 2. API Gateway & Business Logic (`src/lib/ai-gateway-backend.ts`)

Central API handler with server-side functions:

#### Main Handlers:
```typescript
// Diagnostic Analysis
analyzeDiagnostic(request) → DiagnosticAnalysisRequest
  ↓ Stores results in DB
  ↓ Generates recommendations
  ↓ Awards achievements
  ↓ Updates streaks

// Exercise Submission
submitExerciseCompletion(request) → ExerciseSubmissionRequest
  ↓ Analyzes speech quality
  ↓ Updates progress tracking
  ↓ Awards stars & badges
  ↓ Updates daily challenges

// Progress & Analytics
getRecommendedExercises(userId) → Exercise[]
getParentChildAnalytics(parentId, childId) → Analytics
generateProgressReport(userId) → ProgressReport
```

#### Business Logic Flow:

```
User completes exercise
    ↓
submitExerciseCompletion()
    ↓
analyzeSpeech() - Detect issues & score
    ↓
updateExerciseProgress() - Track attempts/completions
    ↓
addStarsToUser() - Award based on score
    ↓
checkAndAwardAchievements() - Check unlock criteria
    ↓
updateStreakOnActivity() - Maintain daily streak
    ↓
updateDailyChallengeProgress() - Track daily challenge
    ↓
generateExerciseRecommendations() - Create next tasks
    ↓
Response to frontend with feedback
```

### 3. Database Schema

#### Core Tables:

**speech_diagnostics**
- Stores complete diagnostic session results
- Includes test sentences, similarity scores, detected issues
- Stores aggregated problem scores for reference
- Links to recommended exercises

**exercises**
- Library of all available exercises
- Categorized by: pronunciation, breathing, word_repetition, tongue_twister, syllable_isolation, fluency_training
- Difficulty levels: easy, medium, hard
- Target issues array: which problems each exercise helps with
- Flexible JSON content for exercise-specific data

**exercise_progress**
- User's performance tracking per exercise
- Metrics: attempts, completions, best_score, average_score, mastery (0-100)
- Mastery = (completions / (attempts * 0.7)) * 100
- Only incremented when score >= 70

**speech_analysis_metrics**
- Detailed metrics for each submission
- Scores: clarity, fluency, articulation (0-100 each)
- Detected issues array
- Links to exercise and exercise library

**achievements**
- Badge definitions with unlock criteria
- Types: milestone, streak, improvement, completion, special
- Star rewards for unlocking
- Flexible criteria in JSON format

**user_achievements**
- Junction table linking users to achievements
- Timestamp of unlock
- Prevents duplicate awards via UNIQUE constraint

**streaks**
- Tracks current and longest daily streaks
- Updated on any activity
- Uses DATE comparison to maintain accuracy

**daily_challenges**
- One per day per exercise (if any)
- Target completions (usually 3)
- Star rewards
- Resets daily

**recommended_exercises**
- Personalized recommendations from diagnostics
- Priority based on issue severity
- Expires after 7 days (can be refreshed)
- Links to target issues

#### Row-Level Security (RLS):

All sensitive tables have RLS enabled:
- Users see only their own data
- Parents can see child's data (via parent_id link)
- Achievements and exercises are world-readable
- Service functions bypass RLS when needed

### 4. Gamification System

#### Star System:
- Awarded per exercise based on score (0-10 stars)
- Score * 10 / 100 = stars earned
- Achievements grant additional stars (5-50)
- 10 stars = 1 level
- Shows progression and motivation

#### Achievement System:
- **Milestones**: First diagnostic, level ups (1, 5, 10)
- **Streaks**: 7-day streak, 30-day streak
- **Improvement**: Perfect score (100%), 20% weekly improvement
- **Completion**: Mastering 5 exercises
- **Special**: Unlocked by special conditions

#### Streak System:
- Reset if >1 day without activity
- Continues if activity on consecutive days
- Rewards for maintaining (7-day, 30-day badges)
- Visualized in dashboard

### 5. Recommendation Engine

#### How It Works:

1. **Diagnostic Analysis** identifies problems
2. **Problem Mapping** finds exercises for each issue:
   ```
   rhotacism → "Répétition des sons R"
   sigmatism → "Sons S et Z"
   lambdacism → "Isolation des syllabes" + "Virelangues"
   stuttering → "Respiration diaphragmatique" + "Entraînement de fluidité"
   ```

3. **Priority Calculation** based on severity:
   ```
   priority = (problemScore / 100) * 10
   Range: 0-10 (10 = most urgent)
   ```

4. **Expiration** after 7 days to prevent stale recommendations

5. **Refresh** when new diagnostics are run

#### Exercise Selection Logic:
```typescript
FOR each detected issue:
  - Get top 3 exercises targeting this issue
  - Sort by difficulty (easy first)
  - Set priority based on issue severity
  - Set expiration to 7 days from now
  - Insert into recommended_exercises table
```

### 6. Parent Dashboard

#### Analytics Aggregation:

**Weekly Stats:**
- Exercises completed
- Total sessions
- Average clarity score
- Speech quality trend (+/- %)
- Problem areas focus

**Metrics Tracked:**
- Total activity time
- Exercise categories completed
- Difficulty progression
- Issue improvement tracking
- Streak maintenance

#### Data Views:

```sql
-- Recent metrics (last 10 submissions)
SELECT * FROM speech_analysis_metrics
WHERE user_id = child_id
ORDER BY created_at DESC
LIMIT 10;

-- Weekly aggregation
SELECT 
  DATE_TRUNC('week', created_at) as week,
  COUNT(*) as sessions,
  AVG(clarity_score) as avg_clarity,
  COUNT(CASE WHEN clarity_score >= 70 THEN 1 END) as completions
FROM speech_analysis_metrics
WHERE user_id = child_id
GROUP BY week
ORDER BY week DESC;

-- Issue tracking
SELECT 
  detected_issues,
  COUNT(*) as occurrences
FROM speech_analysis_metrics
WHERE user_id = child_id
GROUP BY detected_issues
ORDER BY occurrences DESC;
```

### 7. Integration with Frontend

#### Frontend Components:

**Diagnostic Page** (`diagnostic.tsx`):
1. Display 6 test sentences
2. Call `listenOnce()` for voice capture
3. Calculate `similarity()` score
4. Collect all results
5. Call `analyzeDiagnostic()` backend function
6. Store results in localStorage
7. Redirect to enfant page with summary

**Enfant Dashboard** (`enfant.tsx`):
1. Display diagnostic results if available
2. Show recommended exercises
3. Link to exercise pages
4. Display current streak and level

**Exercise Pages**:
1. Display exercise content
2. Capture speech via `listenOnce()`
3. Call `submitExerciseCompletion()` backend function
4. Display immediate feedback
5. Show achievements unlocked

## Implementation Steps

### Phase 1: Setup ✅
- [x] Create database migrations
- [x] Define RLS policies
- [x] Seed exercises library

### Phase 2: Speech Analysis ✅
- [x] Implement problem detection algorithms
- [x] Create similarity scoring
- [x] Build aggregation functions

### Phase 3: Core API ✅
- [x] Diagnostic analysis endpoint
- [x] Exercise submission endpoint
- [x] Progress tracking functions
- [x] Achievement system

### Phase 4: Gamification ✅
- [x] Star system
- [x] Streak tracking
- [x] Achievement unlocking
- [x] Level progression

### Phase 5: Recommendations ✅
- [x] Exercise recommendation generation
- [x] Priority-based sorting
- [x] Expiration management

### Phase 6: Parent Dashboard
- [ ] Analytics aggregation views
- [ ] PDF report generation
- [ ] Real-time notifications
- [ ] Parent UI components

### Phase 7: Testing & Optimization
- [ ] Unit tests for speech analysis
- [ ] Integration tests for API
- [ ] Performance optimization
- [ ] Load testing

### Phase 8: Deployment
- [ ] Environment configuration
- [ ] Database backup strategy
- [ ] Monitoring & logging
- [ ] CI/CD pipeline

## Key Design Decisions

### 1. Supabase for Backend
- **Why**: Provides built-in authentication, real-time updates, and RLS
- **Trade-off**: Less control vs. faster development

### 2. Speech Analysis on Client
- **Why**: Reduces server load, instant feedback, privacy
- **Trade-off**: Less accurate, relies on Web Speech API

### 3. JSONB for Flexible Data
- **Why**: Supports different exercise types without schema changes
- **Trade-off**: Less queryable, requires parsing

### 4. Array Types for Issues
- **Why**: Natural representation of multiple problems
- **Trade-off**: Less normalized, requires custom functions

### 5. Materialized Stats in Profiles
- **Why**: Fast lookup, simple schema
- **Trade-off**: Requires manual updates, eventual consistency

## Performance Considerations

### Query Optimization:
- Index on `(user_id, created_at)` for recent metrics
- Index on exercise_id and user_id for progress
- Partial index on `is_active = true` for exercises

### Caching:
- Cache exercises list (24-hour TTL)
- Cache recommendations (1-hour TTL)
- Cache user profile stats (5-minute TTL)

### Batch Operations:
- Batch insert achievements
- Batch update progress
- Batch generate recommendations

## Security Considerations

### Authentication:
- All requests require Supabase JWT
- Tokens validated server-side
- Child accounts linked only to parent

### Data Privacy:
- RLS prevents cross-user data access
- Parent-child relationship verified
- No data sold or shared with third parties
- GDPR-compliant data retention

### Input Validation:
- Sanitize all text inputs
- Validate user IDs and timestamps
- Rate limiting on submissions

## Monitoring & Logging

### Key Metrics to Track:
- Diagnostic completion rate
- Exercise submission success rate
- Average speech quality per age group
- Achievement unlock rates
- Recommendation effectiveness

### Logs to Implement:
- User progression milestones
- Error rates and types
- Performance metrics
- Usage patterns

## Future Enhancements

### ML Integration:
- Advanced speech quality assessment
- Voice comparison analysis
- Personalized exercise difficulty scaling
- Predictive issue detection

### External APIs:
- Google Cloud Speech-to-Text for enhanced accuracy
- Azure Cognitive Services for advanced analysis
- SendGrid for parent notifications

### Features:
- Real-time parent notifications
- Social challenges between friends
- Custom exercise creation
- Integration with professional SLPs

## References

### Related Files:
- Speech Analysis: `src/lib/speech-analysis.ts`
- API Handlers: `src/lib/ai-gateway-backend.ts`
- Database Schema: `supabase/migrations/20260514180000_*.sql`
- API Docs: `API_DOCUMENTATION.md`

### External References:
- Supabase Docs: https://supabase.com/docs
- Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- Speech Disorders: https://www.nidcd.nih.gov/health/speech-disorders

---

**Last Updated**: May 14, 2026
**Version**: 1.0
**Maintainers**: Voice Voyager AI Team
