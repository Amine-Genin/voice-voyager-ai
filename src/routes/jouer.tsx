import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mic, Volume2, Star, RefreshCw, Check, X } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { isSpeechSupported, listenOnce, similarity, speak } from "@/lib/speech";
import { useServerFn } from "@tanstack/react-start";
import { recordSession } from "@/lib/sessions.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/jouer")({
  component: JouerPage,
});

type Level = "facile" | "moyen" | "difficile";

const WORDS: Record<Level, string[]> = {
  facile: ["papa", "maman", "soleil", "chat", "ballon", "lune", "fleur", "doudou"],
  moyen: ["girafe", "papillon", "chocolat", "bicyclette", "framboise", "éléphant"],
  difficile: [
    "anticonstitutionnel",
    "spaghetti",
    "kangourou",
    "extraordinaire",
    "rhinocéros",
  ],
};

function pick(level: Level) {
  const list = WORDS[level];
  return list[Math.floor(Math.random() * list.length)];
}

function JouerPage() {
  const record = useServerFn(recordSession);
  const [level, setLevel] = useState<Level>("facile");
  const [word, setWord] = useState(WORDS.facile[0]);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<{
    transcript: string;
    score: number;
  } | null>(null);
  const [supported, setSupported] = useState(true);
  const [stars, setStars] = useState(0);

  useEffect(() => {
    setSupported(isSpeechSupported());
  }, []);

  useEffect(() => {
    setWord(pick(level));
    setResult(null);
  }, [level]);

  const next = () => {
    let w = pick(level);
    if (w === word) w = pick(level);
    setWord(w);
    setResult(null);
  };

  const tryListen = async () => {
    setResult(null);
    setListening(true);
    try {
      const r = await listenOnce("fr-FR");
      const sim = similarity(r.transcript, word);
      const score = Math.round(sim * 100);
      setResult({ transcript: r.transcript, score });
      record({ data: {
        type: "prononciation",
        score,
        duration_sec: 4,
        detail: `${word} → "${r.transcript}"`,
      }}).then((res) => setStars((s) => s + (res?.starsEarned ?? 0))).catch(() => {});
    } catch (e) {
      setResult({
        transcript: e instanceof Error ? e.message : "Erreur",
        score: 0,
      });
    } finally {
      setListening(false);
    }
  };

  const success = (result?.score ?? 0) >= 70;

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Jeu de prononciation</h1>
          <span className="inline-flex items-center gap-1 text-sm font-semibold">
            <Star className="h-4 w-4 fill-primary text-primary" /> {stars}
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          {(["facile", "moyen", "difficile"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                level === l
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {l[0].toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>

        <section className="mt-8 rounded-3xl bg-gradient-warm p-8 sm:p-12 text-center shadow-soft">
          <p className="text-sm font-medium text-foreground/70">Répète après Foxy :</p>
          <h2 className="mt-3 font-display text-5xl sm:text-6xl font-extrabold tracking-tight">
            {word}
          </h2>
          <button
            onClick={() => speak(word)}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-background/80 px-5 py-2.5 text-sm font-medium hover:bg-background"
          >
            <Volume2 className="h-4 w-4" /> Écouter
          </button>

          <div className="mt-8 flex justify-center">
            <button
              onClick={tryListen}
              disabled={!supported || listening}
              className={`relative h-28 w-28 rounded-full bg-primary text-primary-foreground shadow-pop flex items-center justify-center hover:scale-105 transition-all disabled:opacity-60 ${
                listening ? "animate-pulse" : ""
              }`}
            >
              <Mic className="h-12 w-12" />
              {listening && (
                <span className="absolute inset-0 rounded-full ring-8 ring-primary/30 animate-ping" />
              )}
            </button>
          </div>
          <p className="mt-3 text-sm text-foreground/70">
            {listening ? "Je t'écoute…" : "Touche le micro et parle !"}
          </p>
          {!supported && (
            <p className="mt-3 text-sm text-destructive">
              Ton navigateur ne supporte pas la reconnaissance vocale. Essaie
              avec Chrome.
            </p>
          )}
        </section>

        {result && (
          <section
            className={`mt-6 rounded-2xl p-6 shadow-soft border-2 ${
              success
                ? "bg-accent/40 border-accent"
                : "bg-secondary/30 border-secondary"
            }`}
          >
            <div className="flex items-center gap-3">
              <img src={mascot} alt="" className="h-14 w-14" />
              <div className="flex-1">
                <p className="font-semibold flex items-center gap-2">
                  {success ? (
                    <>
                      <Check className="h-5 w-5 text-accent-foreground" /> Bravo !
                    </>
                  ) : (
                    <>
                      <X className="h-5 w-5" /> On réessaye ?
                    </>
                  )}
                  <span className="ml-auto text-sm font-bold">
                    {result.score}/100
                  </span>
                </p>
                <p className="text-sm text-foreground/70 mt-1">
                  Tu as dit :{" "}
                  <em className="font-medium">"{result.transcript}"</em>
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={tryListen}
                className="flex-1 rounded-xl bg-background py-3 font-medium hover:bg-muted flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Réessayer
              </button>
              <button
                onClick={next}
                className="flex-1 rounded-xl bg-primary text-primary-foreground py-3 font-semibold shadow-soft"
              >
                Mot suivant →
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
