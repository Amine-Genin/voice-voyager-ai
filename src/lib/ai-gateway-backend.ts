/**
 * Backend API Handlers & Business Logic for Voice Voyager AI
 * Server-side functions for diagnostics, exercises, achievements, and gamification
 */

import { supabase } from "@/integrations/supabase/client";
import {
  analyzeSpeech,
  aggregateDiagnosticResults,
  type SpeechAnalysisResult,
  type DiagnosticSummary,
} from "@/lib/speech-analysis";

// ===== TYPES =====
export interface DiagnosticAnalysisRequest {
  userId: string;
  testResults: Array<{
    sentence: string;
    spokenText: string;
    similarity: number;
    duration: number;
  }>;
}

export interface ExerciseSubmissionRequest {
  userId: string;
  exerciseId: string;
  spokenText: string;
  targetText: string;
  duration: number;
}

// ===== DIAGNOSTIC ANALYSIS API =====
export async function analyzeDiagnostic(
  request: DiagnosticAnalysisRequest
): Promise<{ success: boolean; diagnosticId?: string; summary?: DiagnosticSummary; error?: string }> {
  try {
    const { userId, testResults } = request;

    // Analyze each test result
    const analysisResults: SpeechAnalysisResult[] = testResults.map((result) =>
      analyzeSpeech(result.spokenText, result.sentence, result.duration)
    );

    // Aggregate results
    const summary = aggregateDiagnosticResults(analysisResults);

    // Store diagnostic in database
    const { data: diagnostic, error } = await supabase
      .from("speech_diagnostics")
      .insert({
        user_id: userId,
        test_results: testResults.map((result, idx) => ({
          ...result,
          issues: analysisResults[idx].detectedIssues,
        })),
        average_clarity: summary.averageClarity,
        detected_issues: summary.detectedIssuesOverall,
        overall_speech_quality: summary.speechQuality,
        rhotacism_score: Math.round(summary.problemScores.rhotacism),
        sigmatism_score: Math.round(summary.problemScores.sigmatism),
        lambdacism_score: Math.round(summary.problemScores.lambdacism),
        stuttering_score: Math.round(summary.problemScores.stuttering),
        articulation_score: Math.round(summary.problemScores.articulation),
        completed: true,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Diagnostic storage error:", error);
      return { success: false, error: error.message };
    }

    // Award achievement for first diagnostic
    await awardAchievementIfEarned(userId, "first_diagnostic");

    // Generate personalized exercise recommendations
    await generateExerciseRecommendations(userId, summary);

    // Update streaks
    await updateStreakOnActivity(userId);

    return {
      success: true,
      diagnosticId: diagnostic.id,
      summary,
    };
  } catch (err) {
    console.error("Diagnostic analysis error:", err);
    return { success: false, error: String(err) };
  }
}

// ===== EXERCISE SUBMISSION API =====
export async function submitExerciseCompletion(
  request: ExerciseSubmissionRequest
): Promise<{ success: boolean; score?: number; starsEarned?: number; error?: string }> {
  try {
    const { userId, exerciseId, spokenText, targetText, duration } = request;

    // Analyze speech for this exercise
    const analysis = analyzeSpeech(spokenText, targetText, duration);

    // Store analysis metrics
    const { error: metricsError } = await supabase
      .from("speech_analysis_metrics")
      .insert({
        user_id: userId,
        exercise_id: exerciseId,
        spoken_text: spokenText,
        target_text: targetText,
        similarity_score: analysis.problems.clarity / 100,
        speech_duration: duration,
        speech_rate: (spokenText.split(/\s+/).length / duration) * 60,
        detected_issues: analysis.detectedIssues,
        clarity_score: Math.round(analysis.problems.clarity),
        fluency_score: Math.round(analysis.problems.fluency),
        articulation_score: Math.round(100 - analysis.problems.articulation),
      });

    if (metricsError) {
      console.error("Metrics storage error:", metricsError);
      return { success: false, error: metricsError.message };
    }

    // Update exercise progress
    const score = analysis.overallQuality;
    const starsEarned = Math.floor((score / 100) * 10); // Max 10 stars per exercise

    await updateExerciseProgress(userId, exerciseId, score);

    // Add stars to user profile
    if (starsEarned > 0) {
      await addStarsToUser(userId, starsEarned);
    }

    // Check for achievements
    await checkAndAwardAchievements(userId);

    // Update streak
    await updateStreakOnActivity(userId);

    // Check daily challenge
    await updateDailyChallengeProgress(userId, exerciseId);

    return {
      success: true,
      score,
      starsEarned,
    };
  } catch (err) {
    console.error("Exercise submission error:", err);
    return { success: false, error: String(err) };
  }
}

// ===== PROGRESS TRACKING =====
async function updateExerciseProgress(
  userId: string,
  exerciseId: string,
  score: number
): Promise<void> {
  const { data: existing } = await supabase
    .from("exercise_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("exercise_id", exerciseId)
    .single();

  const attempts = (existing?.attempts || 0) + 1;
  const completions = (existing?.completions || 0) + (score >= 70 ? 1 : 0);
  const bestScore = Math.max(existing?.best_score || 0, score);
  const averageScore =
    (existing?.average_score || 0) * (attempts - 1) + score / attempts;

  // Calculate mastery (based on completions and consistency)
  const mastery = Math.min(
    100,
    (completions / Math.max(1, attempts * 0.7)) * 100
  );

  await supabase
    .from("exercise_progress")
    .upsert(
      {
        user_id: userId,
        exercise_id: exerciseId,
        attempts,
        completions,
        best_score: bestScore,
        average_score: averageScore,
        mastery: Math.round(mastery),
        last_attempted: new Date().toISOString(),
      },
      { onConflict: "user_id,exercise_id" }
    );
}

// ===== STAR SYSTEM =====
async function addStarsToUser(userId: string, stars: number): Promise<void> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("stars")
    .eq("id", userId)
    .single();

  if (!profile) return;

  const newStars = (profile.stars || 0) + stars;
  const newLevel = Math.floor(newStars / 10) + 1;

  await supabase
    .from("profiles")
    .update({ stars: newStars })
    .eq("id", userId);

  // Check for level up achievements
  await checkLevelUpAchievements(userId, newLevel);
}

// ===== STREAK MANAGEMENT =====
export async function updateStreakOnActivity(userId: string): Promise<void> {
  const today = new Date().toISOString().split("T")[0];

  const { data: streak } = await supabase
    .from("streaks")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (!streak) {
    // First streak entry
    await supabase.from("streaks").insert({
      user_id: userId,
      current_streak: 1,
      longest_streak: 1,
      last_activity_date: today,
    });
    return;
  }

  const lastActivityDate = streak.last_activity_date;

  // Calculate if today's activity continues the streak
  const lastDate = new Date(lastActivityDate);
  const todayDate = new Date(today);
  const daysDiff = Math.floor(
    (todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  let newCurrentStreak = streak.current_streak;
  if (daysDiff === 1) {
    newCurrentStreak = streak.current_streak + 1;
  } else if (daysDiff > 1) {
    newCurrentStreak = 1; // Reset streak if more than 1 day passed
  }
  // else daysDiff === 0: same day, no change

  const newLongestStreak = Math.max(
    streak.longest_streak || 1,
    newCurrentStreak
  );

  await supabase
    .from("streaks")
    .update({
      current_streak: newCurrentStreak,
      longest_streak: newLongestStreak,
      last_activity_date: today,
    })
    .eq("user_id", userId);

  // Check for streak achievements
  if (newCurrentStreak === 7) {
    await awardAchievementIfEarned(userId, "streak_7");
  }
  if (newCurrentStreak === 30) {
    await awardAchievementIfEarned(userId, "streak_30");
  }
}

// ===== ACHIEVEMENT SYSTEM =====
async function checkAndAwardAchievements(userId: string): Promise<void> {
  // First exercise
  const { count: exerciseCount } = await supabase
    .from("speech_analysis_metrics")
    .select("*", { count: "exact", head: 0 })
    .eq("user_id", userId);

  if (exerciseCount === 1) {
    await awardAchievementIfEarned(userId, "first_exercise");
  }

  // Perfect score
  const { data: metrics } = await supabase
    .from("speech_analysis_metrics")
    .select("clarity_score")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (metrics?.clarity_score === 100) {
    await awardAchievementIfEarned(userId, "perfect_score");
  }

  // Check mastery achievement
  const { count: masteredCount } = await supabase
    .from("exercise_progress")
    .select("*", { count: "exact", head: 0 })
    .eq("user_id", userId)
    .gte("mastery", 80);

  if (masteredCount >= 5) {
    await awardAchievementIfEarned(userId, "speech_master");
  }
}

async function awardAchievementIfEarned(
  userId: string,
  achievementCode: string
): Promise<void> {
  // Get achievement
  const { data: achievement } = await supabase
    .from("achievements")
    .select("id")
    .eq("code", achievementCode)
    .single();

  if (!achievement) return;

  // Check if already earned
  const { data: existing } = await supabase
    .from("user_achievements")
    .select("id")
    .eq("user_id", userId)
    .eq("achievement_id", achievement.id)
    .single();

  if (existing) return; // Already earned

  // Award achievement
  await supabase.from("user_achievements").insert({
    user_id: userId,
    achievement_id: achievement.id,
  });

  // Add star reward
  const { data: achievementData } = await supabase
    .from("achievements")
    .select("star_reward")
    .eq("id", achievement.id)
    .single();

  if (achievementData?.star_reward) {
    await addStarsToUser(userId, achievementData.star_reward);
  }
}

async function checkLevelUpAchievements(userId: string, level: number): Promise<void> {
  if (level === 1) {
    await awardAchievementIfEarned(userId, "level_1");
  } else if (level === 5) {
    await awardAchievementIfEarned(userId, "level_5");
  } else if (level === 10) {
    await awardAchievementIfEarned(userId, "level_10");
  }
}

// ===== EXERCISE RECOMMENDATIONS =====
export async function generateExerciseRecommendations(
  userId: string,
  summary: DiagnosticSummary
): Promise<void> {
  if (summary.detectedIssuesOverall.length === 0) return;

  // Get exercises for detected issues
  for (const issue of summary.detectedIssuesOverall) {
    const { data: exercises } = await supabase
      .from("exercises")
      .select("id")
      .contains("target_issues", [issue])
      .eq("is_active", true)
      .limit(3);

    if (!exercises) continue;

    // Calculate priority (higher for more severe issues)
    const severity = summary.problemScores[issue as keyof typeof summary.problemScores] || 0;
    const priority = Math.floor((severity / 100) * 10);

    // Add recommendations
    for (const exercise of exercises) {
      await supabase.from("recommended_exercises").upsert(
        {
          user_id: userId,
          exercise_id: exercise.id,
          target_issue: issue,
          priority,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
        },
        { onConflict: "user_id,exercise_id" }
      );
    }
  }
}

export async function getRecommendedExercises(userId: string): Promise<any[]> {
  const { data: recommendations } = await supabase
    .from("recommended_exercises")
    .select(
      `
      id,
      target_issue,
      priority,
      exercises:exercise_id (
        id,
        title,
        description,
        category,
        difficulty
      )
    `
    )
    .eq("user_id", userId)
    .order("priority", { ascending: false });

  return recommendations || [];
}

// ===== DAILY CHALLENGES =====
async function updateDailyChallengeProgress(
  userId: string,
  exerciseId: string
): Promise<void> {
  const today = new Date().toISOString().split("T")[0];

  // Find today's challenge for this exercise
  const { data: challenge } = await supabase
    .from("daily_challenges")
    .select("id")
    .eq("challenge_date", today)
    .eq("exercise_id", exerciseId)
    .single();

  if (!challenge) return;

  // Update progress
  const { data: existing } = await supabase
    .from("daily_challenge_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("challenge_id", challenge.id)
    .single();

  const completions = (existing?.completions || 0) + 1;

  await supabase.from("daily_challenge_progress").upsert(
    {
      user_id: userId,
      challenge_id: challenge.id,
      completions,
      completed_at:
        completions >= (challenge.target_completions || 3)
          ? new Date().toISOString()
          : existing?.completed_at,
    },
    { onConflict: "user_id,challenge_id" }
  );
}

// ===== PARENT DASHBOARD ANALYTICS =====
export async function getParentChildAnalytics(
  parentId: string,
  childId: string
): Promise<any> {
  // Get child's progress metrics
  const { data: exerciseProgress } = await supabase
    .from("exercise_progress")
    .select("*")
    .eq("user_id", childId)
    .limit(10);

  const { data: diagnostics } = await supabase
    .from("speech_diagnostics")
    .select("*")
    .eq("user_id", childId)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: metrics } = await supabase
    .from("speech_analysis_metrics")
    .select("*")
    .eq("user_id", childId)
    .order("created_at", { ascending: false })
    .limit(20);

  // Calculate trends
  const avgClarity =
    metrics?.reduce((sum, m) => sum + m.clarity_score, 0) / (metrics?.length || 1) || 0;

  const exercisesCompleted = exerciseProgress?.reduce(
    (sum, p) => sum + p.completions,
    0
  ) || 0;

  const issues = diagnostics?.[0]?.detected_issues || [];

  return {
    childId,
    exercisesCompleted,
    totalSessions: metrics?.length || 0,
    averageClarity: Math.round(avgClarity),
    recentMetrics: metrics?.slice(0, 10) || [],
    diagnostics: diagnostics || [],
    exercises: exerciseProgress || [],
    primaryIssues: issues,
  };
}

// ===== USER PROGRESS REPORT =====
export async function generateProgressReport(userId: string): Promise<any> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  const { data: diagnostics } = await supabase
    .from("speech_diagnostics")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: achievements } = await supabase
    .from("user_achievements")
    .select(
      `
      unlocked_at,
      achievements (
        title,
        description,
        icon,
        star_reward
      )
    `
    )
    .eq("user_id", userId)
    .order("unlocked_at", { ascending: false });

  const { data: streak } = await supabase
    .from("streaks")
    .select("*")
    .eq("user_id", userId)
    .single();

  const { data: exerciseProgress } = await supabase
    .from("exercise_progress")
    .select("*")
    .order("mastery", { ascending: false })
    .limit(5)
    .eq("user_id", userId);

  return {
    profile,
    level: Math.floor((profile?.stars || 0) / 10) + 1,
    stars: profile?.stars || 0,
    diagnostics,
    achievements,
    streak,
    topExercises: exerciseProgress || [],
  };
}
