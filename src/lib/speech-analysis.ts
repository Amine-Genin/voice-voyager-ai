/**
 * Speech Analysis Engine
 * Detects speech problems and scores clarity, fluency, and articulation
 */

export interface SpeechProblemScore {
  rhotacism: number;        // /r/ sound issues (0-100)
  sigmatism: number;        // /s/ sound issues (0-100)
  lambdacism: number;       // /l/ sound issues (0-100)
  stuttering: number;       // Stuttering patterns (0-100)
  articulation: number;     // General articulation (0-100)
  clarity: number;          // Overall clarity (0-100)
  fluency: number;          // Speech fluency (0-100)
}

export interface SpeechAnalysisResult {
  problems: SpeechProblemScore;
  detectedIssues: string[];
  overallQuality: number;
  recommendations: string[];
}

// ===== NORMALIZATION UTILITY =====
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s]/g, "")
    .trim();
}

// ===== SIMILARITY SCORING (Levenshtein) =====
export function calculateSimilarity(actual: string, expected: string): number {
  const a = normalize(actual);
  const b = normalize(expected);

  if (!a || !b) return 0;
  if (a === b) return 1;

  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }

  return 1 - dp[m][n] / Math.max(m, n);
}

// ===== RHOTACISM DETECTION (/r/ sound issues) =====
function detectRhotacism(spoken: string, target: string): number {
  const spokenNorm = normalize(spoken);
  const targetNorm = normalize(target);

  // Count r's in target
  const rInTarget = (targetNorm.match(/r/g) || []).length;
  if (rInTarget === 0) return 0;

  // Count r's in spoken
  const rInSpoken = (spokenNorm.match(/r/g) || []).length;

  // Missing r's or misplaced
  const missing = Math.max(0, rInTarget - rInSpoken);

  // Check for common r→w substitution (common in rhotacism)
  const wSubstitutions = (spokenNorm.match(/w/g) || []).length;

  // Score: how many r's are misplaced
  return Math.min(100, ((missing + wSubstitutions * 0.5) / rInTarget) * 100);
}

// ===== SIGMATISM DETECTION (/s/ sound issues) =====
function detectSigmatism(spoken: string, target: string): number {
  const spokenNorm = normalize(spoken);
  const targetNorm = normalize(target);

  // Count s/z sounds in target
  const sInTarget = (targetNorm.match(/[sz]/g) || []).length;
  if (sInTarget === 0) return 0;

  // Count s/z sounds in spoken
  const sInSpoken = (spokenNorm.match(/[sz]/g) || []).length;

  // Check for common s→th substitution (interdental lisp)
  const thPresent = spokenNorm.includes("th");

  const missing = Math.max(0, sInTarget - sInSpoken);

  return Math.min(100, ((missing + (thPresent ? 20 : 0)) / sInTarget) * 100);
}

// ===== LAMBDACISM DETECTION (/l/ sound issues) =====
function detectLambdacism(spoken: string, target: string): number {
  const spokenNorm = normalize(spoken);
  const targetNorm = normalize(target);

  // Count l's in target
  const lInTarget = (targetNorm.match(/l/g) || []).length;
  if (lInTarget === 0) return 0;

  // Count l's in spoken
  const lInSpoken = (spokenNorm.match(/l/g) || []).length;

  // Check for common l→w substitution (lateral lisp)
  const wCount = (spokenNorm.match(/w/g) || []).length;

  const missing = Math.max(0, lInTarget - lInSpoken);

  return Math.min(100, ((missing + wCount * 0.3) / lInTarget) * 100);
}

// ===== STUTTERING PATTERN DETECTION =====
function detectStuttering(spoken: string, duration: number): number {
  const words = spoken.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;

  if (wordCount === 0) return 0;

  // Check for repetitions (common stuttering sign)
  let repetitions = 0;
  for (let i = 1; i < words.length; i++) {
    const similarity = calculateSimilarity(words[i], words[i - 1]);
    if (similarity > 0.8) repetitions++;
  }

  // Check for prolongations (sound stretching) - detected by speech duration
  const avgDurationPerWord = (duration * 1000) / wordCount;
  const unusuallyLong = avgDurationPerWord > 800; // > 800ms per word might indicate prolongation

  // Score based on repetitions and unusual duration patterns
  const repetitionScore = (repetitions / Math.max(1, wordCount)) * 100;
  const durationScore = unusuallyLong ? 30 : 0;

  return Math.min(100, repetitionScore + durationScore);
}

// ===== ARTICULATION CLARITY SCORING =====
function scoreArticulation(actual: string, target: string): number {
  const similarity = calculateSimilarity(actual, target);

  // Below 60% similarity indicates articulation issues
  if (similarity < 0.6) {
    return Math.max(0, similarity * 100);
  }

  return 100;
}

// ===== FLUENCY SCORING =====
function scoreFluency(spoken: string, duration: number): number {
  const words = spoken.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;

  if (wordCount === 0) return 0;

  // Calculate words per minute
  const wpm = (wordCount / duration) * 60;

  // Normal French speech: 150-180 wpm
  // Too fast: > 200 wpm (score reduced)
  // Too slow: < 100 wpm (score reduced)
  // Optimal: 140-180 wpm

  let score = 100;

  if (wpm > 200) {
    score -= (wpm - 200) * 0.5; // Penalize for too fast
  } else if (wpm < 100) {
    score -= (100 - wpm) * 0.5; // Penalize for too slow
  }

  return Math.max(0, Math.min(100, score));
}

// ===== OVERALL CLARITY SCORING =====
function scoreClarity(
  similarity: number,
  articulation: number,
  fluency: number
): number {
  // Weighted average: similarity is most important
  return (similarity * 100) * 0.5 + articulation * 0.3 + fluency * 0.2;
}

// ===== MAIN ANALYSIS FUNCTION =====
export function analyzeSpeech(
  spoken: string,
  target: string,
  duration: number
): SpeechAnalysisResult {
  // Calculate basic metrics
  const similarity = calculateSimilarity(spoken, target);

  // Calculate problem scores
  const problems: SpeechProblemScore = {
    rhotacism: detectRhotacism(spoken, target),
    sigmatism: detectSigmatism(spoken, target),
    lambdacism: detectLambdacism(spoken, target),
    stuttering: detectStuttering(spoken, duration),
    articulation: 100 - scoreArticulation(spoken, target),
    clarity: 0,
    fluency: scoreFluency(spoken, duration),
  };

  // Calculate clarity (0-100)
  problems.clarity = scoreClarity(similarity, problems.articulation, problems.fluency);

  // Detect issues (threshold: > 30)
  const detectedIssues: string[] = [];
  if (problems.rhotacism > 30) detectedIssues.push("rhotacism");
  if (problems.sigmatism > 30) detectedIssues.push("sigmatism");
  if (problems.lambdacism > 30) detectedIssues.push("lambdacism");
  if (problems.stuttering > 25) detectedIssues.push("stuttering");
  if (problems.articulation > 30) detectedIssues.push("articulation_weak");

  // Speech rate detection
  const wpm = (spoken.split(/\s+/).length / duration) * 60;
  if (wpm > 200) detectedIssues.push("speech_rate_fast");
  if (wpm < 100) detectedIssues.push("speech_rate_slow");

  // Overall clarity threshold
  if (problems.clarity < 60) detectedIssues.push("clarity_low");

  // Overall quality score (average of all metrics, clarity weighted)
  const overallQuality = Math.round(
    (problems.clarity * 0.4 +
      (100 - problems.articulation) * 0.2 +
      problems.fluency * 0.2 +
      (100 - Math.min(problems.rhotacism, problems.sigmatism, problems.lambdacism)) * 0.2) /
      100
  );

  // Generate recommendations
  const recommendations: string[] = [];
  if (problems.rhotacism > 30)
    recommendations.push("Entraîner le son /r/ avec des exercices ciblés");
  if (problems.sigmatism > 30)
    recommendations.push("Travailler les sons sibilants /s/ et /z/");
  if (problems.lambdacism > 30)
    recommendations.push("Pratiquer le son /l/ avec des virelangues");
  if (problems.stuttering > 25)
    recommendations.push("Pratiquer des exercices de fluidité et de respiration");
  if (problems.articulation > 30)
    recommendations.push("Travailler l'articulation syllabe par syllabe");
  if (wpm > 200)
    recommendations.push("Ralentir le débit de parole pour plus de clarté");
  if (wpm < 100) recommendations.push("Pratiquer la parole à un rythme normal");

  return {
    problems,
    detectedIssues,
    overallQuality,
    recommendations,
  };
}

// ===== DIAGNOSTIC AGGREGATION =====
export interface DiagnosticSummary {
  averageClarity: number;
  detectedIssuesOverall: string[];
  primaryIssue: string | null;
  speechQuality: number;
  problemScores: SpeechProblemScore;
}

export function aggregateDiagnosticResults(
  results: SpeechAnalysisResult[]
): DiagnosticSummary {
  if (results.length === 0) {
    return {
      averageClarity: 0,
      detectedIssuesOverall: [],
      primaryIssue: null,
      speechQuality: 0,
      problemScores: {
        rhotacism: 0,
        sigmatism: 0,
        lambdacism: 0,
        stuttering: 0,
        articulation: 0,
        clarity: 0,
        fluency: 0,
      },
    };
  }

  // Calculate averages
  const averageClarity =
    results.reduce((sum, r) => sum + r.problems.clarity, 0) / results.length;

  const avgProblems: SpeechProblemScore = {
    rhotacism:
      results.reduce((sum, r) => sum + r.problems.rhotacism, 0) / results.length,
    sigmatism:
      results.reduce((sum, r) => sum + r.problems.sigmatism, 0) / results.length,
    lambdacism:
      results.reduce((sum, r) => sum + r.problems.lambdacism, 0) / results.length,
    stuttering:
      results.reduce((sum, r) => sum + r.problems.stuttering, 0) / results.length,
    articulation:
      results.reduce((sum, r) => sum + r.problems.articulation, 0) /
      results.length,
    clarity: averageClarity,
    fluency:
      results.reduce((sum, r) => sum + r.problems.fluency, 0) / results.length,
  };

  // Get most common issues
  const issueCounts: { [key: string]: number } = {};
  results.forEach((r) => {
    r.detectedIssues.forEach((issue) => {
      issueCounts[issue] = (issueCounts[issue] || 0) + 1;
    });
  });

  const detectedIssuesOverall = Object.keys(issueCounts)
    .filter((issue) => issueCounts[issue] > results.length * 0.4) // Threshold: > 40% of tests
    .sort((a, b) => issueCounts[b] - issueCounts[a]);

  const primaryIssue =
    detectedIssuesOverall.length > 0 ? detectedIssuesOverall[0] : null;

  // Overall quality
  const speechQuality = Math.round(
    results.reduce((sum, r) => sum + r.overallQuality, 0) / results.length
  );

  return {
    averageClarity,
    detectedIssuesOverall,
    primaryIssue,
    speechQuality,
    problemScores: avgProblems,
  };
}
