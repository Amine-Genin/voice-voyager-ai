// Local progress store for the child. Parent dashboard reads from this.
export type SessionEntry = {
  id: string;
  type: "prononciation" | "respiration" | "compagnon";
  date: string; // ISO
  score: number; // 0-100
  durationSec: number;
  detail?: string;
};

const KEY = "parlami:sessions";
const STARS_KEY = "parlami:stars";
const NAME_KEY = "parlami:childName";

export function getSessions(): SessionEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function addSession(entry: Omit<SessionEntry, "id" | "date">) {
  if (typeof window === "undefined") return;
  const sessions = getSessions();
  sessions.unshift({
    ...entry,
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
  });
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, 200)));
  addStars(Math.max(1, Math.round(entry.score / 20)));
}

export function getStars(): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(STARS_KEY) || "0");
}

export function addStars(n: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STARS_KEY, String(getStars() + n));
}

export function getLevel(stars: number) {
  return Math.floor(stars / 10) + 1;
}

export function getChildName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) || "";
}

export function setChildName(n: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(NAME_KEY, n);
}
