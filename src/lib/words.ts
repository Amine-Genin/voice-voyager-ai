// Word banks for the games.
export const DUEL_WORDS = [
  "papa", "maman", "soleil", "chat", "ballon", "lune", "fleur", "doudou",
  "girafe", "papillon", "chocolat", "framboise", "éléphant",
  "kangourou", "rhinocéros", "spaghetti", "extraordinaire",
];

export type Spell = {
  name: string;
  damage: number;
  color: string; // tailwind color shade
  emoji: string;
};

export const SPELLS: Spell[] = [
  { name: "Lumos", damage: 8, color: "sun", emoji: "✨" },
  { name: "Nox", damage: 6, color: "lavender", emoji: "🌑" },
  { name: "Reparo", damage: 10, color: "mint", emoji: "🔧" },
  { name: "Aguamenti", damage: 14, color: "accent", emoji: "💧" },
  { name: "Stupefix", damage: 16, color: "primary", emoji: "💥" },
  { name: "Petrificus", damage: 18, color: "secondary", emoji: "🪨" },
  { name: "Wingardium", damage: 20, color: "lavender", emoji: "🪶" },
  { name: "Expelliarmus", damage: 22, color: "sun", emoji: "⚡" },
  { name: "Alohomora", damage: 18, color: "accent", emoji: "🗝️" },
  { name: "Sectumsempra", damage: 26, color: "destructive", emoji: "🗡️" },
];

export function pickWord<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
