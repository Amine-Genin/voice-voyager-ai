import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, RefreshCw } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { addSession } from "@/lib/progress";

export const Route = createFileRoute("/respiration")({
  component: RespirationPage,
});

type Phase = "inhale" | "hold" | "exhale";
const SEQUENCE: { phase: Phase; sec: number; label: string }[] = [
  { phase: "inhale", sec: 4, label: "Inspire…" },
  { phase: "hold", sec: 2, label: "Garde…" },
  { phase: "exhale", sec: 6, label: "Souffle…" },
];

function RespirationPage() {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(SEQUENCE[0].sec);
  const [cycles, setCycles] = useState(0);
  const startedAt = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setCount((c) => {
        if (c > 1) return c - 1;
        setStep((s) => {
          const next = (s + 1) % SEQUENCE.length;
          if (next === 0) setCycles((x) => x + 1);
          setCount(SEQUENCE[next].sec);
          return next;
        });
        return SEQUENCE[(step + 1) % SEQUENCE.length].sec;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, step]);

  const start = () => {
    setRunning(true);
    startedAt.current = Date.now();
  };
  const stop = () => {
    setRunning(false);
    if (cycles > 0) {
      const dur = Math.round((Date.now() - startedAt.current) / 1000);
      addSession({
        type: "respiration",
        score: Math.min(100, cycles * 20),
        durationSec: dur,
        detail: `${cycles} cycles`,
      });
    }
  };
  const reset = () => {
    setRunning(false);
    setStep(0);
    setCount(SEQUENCE[0].sec);
    setCycles(0);
  };

  const current = SEQUENCE[step];
  const scale =
    current.phase === "inhale"
      ? 1.4
      : current.phase === "exhale"
        ? 0.8
        : 1.4;

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-bold">Respiration magique</h1>
        <p className="mt-2 text-muted-foreground">
          Suis la bulle pour calmer ta voix avant de parler.
        </p>

        <section className="mt-8 rounded-3xl bg-gradient-play p-10 sm:p-16 shadow-soft text-center">
          <div className="relative h-72 flex items-center justify-center">
            <div
              className="absolute h-56 w-56 rounded-full bg-background/40"
              style={{
                transform: `scale(${scale})`,
                transition: `transform ${current.sec}s ease-in-out`,
              }}
            />
            <div
              className="relative h-40 w-40 rounded-full bg-background shadow-pop flex flex-col items-center justify-center"
              style={{
                transform: `scale(${scale})`,
                transition: `transform ${current.sec}s ease-in-out`,
              }}
            >
              <span className="text-sm text-muted-foreground">
                {current.label}
              </span>
              <span className="text-5xl font-display font-bold mt-1">
                {count}
              </span>
            </div>
          </div>

          <p className="mt-4 text-foreground/70">
            Cycles complétés :{" "}
            <span className="font-bold text-foreground">{cycles}</span>
          </p>

          <div className="mt-6 flex justify-center gap-3">
            {!running ? (
              <button
                onClick={start}
                className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-3 font-semibold shadow-soft"
              >
                <Play className="h-5 w-5" /> Commencer
              </button>
            ) : (
              <button
                onClick={stop}
                className="inline-flex items-center gap-2 rounded-full bg-background px-6 py-3 font-semibold shadow-soft"
              >
                <Pause className="h-5 w-5" /> Pause
              </button>
            )}
            <button
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-full bg-background/70 px-6 py-3 font-medium"
            >
              <RefreshCw className="h-5 w-5" /> Reset
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
