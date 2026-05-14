# Voice Voyager AI - Backend API Documentation

## Overview
This document describes the backend API endpoints for Voice Voyager AI speech therapy platform. All endpoints are secured with Supabase authentication and Row-Level Security policies.

## Base URL
```
Production: https://voice-voyager-ai.example.com/api
Development: http://localhost:5173/api
```

## Authentication
All requests require a valid Supabase JWT token in the `Authorization` header:
```
Authorization: Bearer <jwt_token>
```

---

## Endpoints

### 1. Speech Diagnostics

#### POST /api/diagnostic/analyze
Analyze a complete diagnostic session with multiple test sentences.

**Request Body:**
```json
{
  "userId": "uuid",
  "testResults": [
    {
      "sentence": "Bonjour, comment allez-vous?",
      "spokenText": "Bonjour comment allez vous",
      "similarity": 0.92,
      "duration": 2.5
    }
  ]
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "diagnosticId": "uuid",
  "summary": {
    "averageClarity": 87.5,
    "detectedIssuesOverall": ["sigmatism", "articulation_weak"],
    "primaryIssue": "sigmatism",
    "speechQuality": 85,
    "problemScores": {
      "rhotacism": 15,
      "sigmatism": 42,
      "lambdacism": 8,
      "stuttering": 0,
      "articulation": 22,
      "clarity": 87.5,
      "fluency": 92
    }
  }
}
```

**Response (Error - 400/500):**
```json
{
  "success": false,
  "error": "Error message describing what went wrong"
}
```

**Side Effects:**
- Creates record in `speech_diagnostics` table
- Generates personalized exercise recommendations
- Awards "first_diagnostic" achievement if applicable
- Updates user's streak

---

### 2. Exercise Management

#### GET /api/exercises
Get all available exercises, optionally filtered by category or difficulty.

**Query Parameters:**
- `category` (optional): pronunciation | breathing | word_repetition | tongue_twister | syllable_isolation | fluency_training
- `difficulty` (optional): easy | medium | hard
- `limit` (optional): max results (default: 50)

**Response (200):**
```json
{
  "success": true,
  "exercises": [
    {
      "id": "uuid",
      "title": "Répétition des sons R",
      "description": "Exercice ciblé pour améliorer la prononciation du son /r/",
      "category": "pronunciation",
      "difficulty": "easy",
      "targetIssues": ["rhotacism"],
      "content": {
        "sentences": ["ra", "re", "ri", "ro", "ru"],
        "tips": "Gardez votre langue légèrement en arrière du palais"
      },
      "durationSeconds": 120
    }
  ]
}
```

#### POST /api/exercise/submit
Submit an exercise completion and get immediate feedback.

**Request Body:**
```json
{
  "userId": "uuid",
  "exerciseId": "uuid",
  "spokenText": "ra re ri ro ru",
  "targetText": "ra re ri ro ru",
  "duration": 1.8
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "score": 92,
  "starsEarned": 9,
  "feedback": {
    "clarity": 94,
    "fluency": 90,
    "articulation": 88
  },
  "achievements": ["first_exercise"],
  "nextRecommendation": {
    "exerciseId": "uuid",
    "reason": "Continue working on /r/ pronunciation"
  }
}
```

#### GET /api/exercise/:exerciseId/progress
Get user's progress on a specific exercise.

**Response (200):**
```json
{
  "success": true,
  "progress": {
    "attempts": 5,
    "completions": 3,
    "bestScore": 95,
    "averageScore": 87,
    "mastery": 65,
    "lastAttempted": "2026-05-14T10:30:00Z"
  }
}
```

---

### 3. Recommendations

#### GET /api/profile/:userId/recommended-exercises
Get personalized exercise recommendations based on diagnostic results.

**Response (200):**
```json
{
  "success": true,
  "recommendations": [
    {
      "id": "uuid",
      "exercise": {
        "id": "uuid",
        "title": "Sons S et Z",
        "category": "pronunciation",
        "difficulty": "easy"
      },
      "targetIssue": "sigmatism",
      "priority": 8,
      "reason": "You showed difficulty with /s/ sounds (42% issue score)",
      "expiresAt": "2026-05-21T00:00:00Z"
    }
  ]
}
```

---

### 4. Gamification

#### GET /api/profile/:userId/progress
Get user's overall progress, stars, level, and stats.

**Response (200):**
```json
{
  "success": true,
  "profile": {
    "displayName": "Sophie",
    "stars": 127,
    "level": 13,
    "role": "child"
  },
  "streak": {
    "currentStreak": 7,
    "longestStreak": 12,
    "lastActivityDate": "2026-05-14"
  },
  "achievements": [
    {
      "id": "uuid",
      "code": "first_diagnostic",
      "title": "Premier diagnostic",
      "icon": "🎤",
      "unlockedAt": "2026-05-14T08:30:00Z"
    }
  ],
  "stats": {
    "totalSessions": 24,
    "exercisesCompleted": 12,
    "averageClarity": 87
  }
}
```

#### GET /api/profile/:userId/achievements
Get all achievements and unlock status.

**Response (200):**
```json
{
  "success": true,
  "achievements": [
    {
      "id": "uuid",
      "code": "first_diagnostic",
      "title": "Premier diagnostic",
      "description": "Complétez votre premier diagnostic vocal",
      "type": "milestone",
      "icon": "🎤",
      "starReward": 10,
      "unlockedAt": "2026-05-14T08:30:00Z",
      "isUnlocked": true
    },
    {
      "id": "uuid",
      "code": "level_10",
      "title": "Niveau 10",
      "description": "Atteindre le niveau 10 (100 étoiles)",
      "type": "milestone",
      "icon": "⭐⭐⭐",
      "starReward": 0,
      "isUnlocked": false,
      "progress": "127 / 100"
    }
  ]
}
```

#### GET /api/daily-challenges
Get today's daily challenges.

**Response (200):**
```json
{
  "success": true,
  "challenges": [
    {
      "id": "uuid",
      "exercise": {
        "id": "uuid",
        "title": "Répétition des sons R",
        "category": "pronunciation"
      },
      "targetCompletions": 3,
      "currentProgress": 1,
      "starReward": 10,
      "completed": false
    }
  ]
}
```

---

### 5. Parent Dashboard

#### GET /api/parent/child/:childCode
Get child's progress and analytics for parent dashboard.

**Response (200):**
```json
{
  "success": true,
  "child": {
    "displayName": "Sophie",
    "joinedAt": "2026-05-01T00:00:00Z",
    "age": 8
  },
  "analytics": {
    "exercisesCompleted": 12,
    "totalSessions": 24,
    "averageClarity": 87,
    "speechQualityTrend": 12,
    "weeklyStats": {
      "completions": 5,
      "averageScore": 88,
      "improvementAreas": ["sigmatism", "articulation_weak"]
    }
  },
  "recentActivity": [
    {
      "date": "2026-05-14",
      "exercise": "Sons S et Z",
      "score": 92,
      "clarity": 94
    }
  ],
  "diagnostics": [
    {
      "date": "2026-05-14T08:30:00Z",
      "averageClarity": 87.5,
      "detectedIssues": ["sigmatism"],
      "speechQuality": 85
    }
  ]
}
```

#### GET /api/parent/child/:childCode/report
Generate a detailed parent report in PDF format.

**Query Parameters:**
- `period` (optional): week | month | all (default: week)

**Response:**
PDF file download

---

### 6. Speech Analysis

#### POST /api/speech-analysis/detect-issues
Detailed speech problem detection for diagnostic purposes.

**Request Body:**
```json
{
  "spokenText": "la li lo lu",
  "targetText": "la li lo lu",
  "duration": 2.3
}
```

**Response (200):**
```json
{
  "success": true,
  "analysis": {
    "problems": {
      "rhotacism": 0,
      "sigmatism": 0,
      "lambdacism": 15,
      "stuttering": 0,
      "articulation": 8,
      "clarity": 92,
      "fluency": 88
    },
    "detectedIssues": [],
    "overallQuality": 90,
    "recommendations": ["Continue practicing /l/ sound in different word positions"]
  }
}
```

---

## Error Responses

### 400 Bad Request
Invalid request parameters or missing required fields.

```json
{
  "success": false,
  "error": "Missing required field: userId",
  "code": "INVALID_REQUEST"
}
```

### 401 Unauthorized
Invalid or missing authentication token.

```json
{
  "success": false,
  "error": "Unauthorized",
  "code": "AUTH_ERROR"
}
```

### 403 Forbidden
User doesn't have permission to access the resource.

```json
{
  "success": false,
  "error": "Access denied",
  "code": "FORBIDDEN"
}
```

### 404 Not Found
Resource not found.

```json
{
  "success": false,
  "error": "Exercise not found",
  "code": "NOT_FOUND"
}
```

### 500 Internal Server Error
Server error.

```json
{
  "success": false,
  "error": "Internal server error",
  "code": "SERVER_ERROR"
}
```

---

## Database Schema Summary

### speech_diagnostics
Stores complete diagnostic sessions with test results and detected issues.

### exercises
Library of exercises categorized by type and difficulty, targeting specific speech issues.

### exercise_progress
Tracks user's performance on each exercise (attempts, completions, mastery score).

### speech_analysis_metrics
Detailed metrics for each exercise submission (clarity, fluency, articulation scores).

### achievements
Badge definitions with criteria and star rewards.

### user_achievements
User achievement unlocks with timestamps.

### streaks
Daily activity streaks for gamification.

### daily_challenges
Daily exercise challenges that reset each day.

### recommended_exercises
Personalized recommendations based on diagnostic results.

### parent_child_analytics
Aggregated analytics for parent dashboard.

---

## Rate Limiting

- 100 requests per minute per user
- 10 concurrent requests per session

Responses include:
- `X-RateLimit-Limit`: Total requests allowed
- `X-RateLimit-Remaining`: Requests remaining
- `X-RateLimit-Reset`: Unix timestamp when limit resets

---

## Implementation Notes

### For Frontend Developers:
1. Always include User ID in requests (typically from `auth.user().id`)
2. Handle error responses gracefully with user-friendly messages
3. Use progress updates to show real-time feedback
4. Cache exercise recommendations for 1 hour
5. Implement optimistic UI updates for better UX

### For Backend Developers:
1. All analysis functions are in `src/lib/speech-analysis.ts`
2. API handlers are in `src/lib/ai-gateway-backend.ts`
3. Database migrations in `supabase/migrations/`
4. Ensure RLS policies are enforced on all queries
5. Use transactions for multi-table updates
6. Implement proper error logging and monitoring

---

## Example Integration Flow

1. User completes diagnostic
2. Frontend calls `POST /api/diagnostic/analyze` with test results
3. Backend analyzes speech patterns
4. Backend stores results and generates recommendations
5. Backend awards achievements and updates streak
6. Frontend displays summary and next steps
7. Frontend fetches recommendations with `GET /api/profile/{userId}/recommended-exercises`
8. User starts exercises
9. Each submission is tracked and scored
10. Progress aggregates for parent dashboard

---

## Future Enhancements

- Real-time session sharing with parents
- Live progress notifications
- Advanced ML-based speech quality assessment
- Voice comparison analysis (target vs. child)
- Social features (friend challenges, leaderboards)
- Integration with external SLPs (Speech Language Pathologists)
- Offline mode with sync
- Multi-language support
