import { describe, it, expect } from "bun:test";
import { calculateSimilarity, analyzeSpeech } from "../speech-analysis";

describe("speech-analysis", () => {
  it("calculateSimilarity returns 1.0 for identical strings", () => {
    expect(calculateSimilarity("bonjour", "bonjour")).toBeCloseTo(1.0, 6);
  });

  it("calculateSimilarity returns lower score for different strings", () => {
    const s = calculateSimilarity("bonjour", "bonjou");
    expect(s).toBeGreaterThan(0.5);
    expect(s).toBeLessThan(1.0);
  });

  it("analyzeSpeech detects common issues shape", () => {
    const sample = "Je veux jouer au ballon";
    // duration in seconds
    const duration = 2.5;
    const res = analyzeSpeech(sample, sample, duration);
    expect(res).toHaveProperty("problems");
    expect(res).toHaveProperty("detectedIssues");
    expect(res).toHaveProperty("overallQuality");
    expect(res).toHaveProperty("recommendations");
    expect(typeof res.overallQuality).toBe("number");
    expect(Array.isArray(res.detectedIssues)).toBe(true);
  });
});
