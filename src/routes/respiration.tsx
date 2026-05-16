import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Play, Pause, RefreshCw } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { recordSession } from "@/lib/sessions.functions";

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
  const record = useServerFn(recordSession);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(SEQUENCE[0].sec);
  const [cycles, setCycles] = useState(0);
  const startedAt = useRef<number>(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tick = () => {
    setCount((c) => {
      if (c > 1) return c - 1;
      setStep((s) => {
        const next = (s + 1) % SEQUENCE.length;
        if (next === 0) setCycles((x) => x + 1);
        setCount(SEQUENCE[next].sec);
        return next;
      });
      return c;
    });
  };

  const start = () => {
    setRunning(true);
    startedAt.current = Date.now();
    timerRef.current = setInterval(tick, 1000);
  };

  const stop = (currentCycles: number) => {
    setRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (currentCycles > 0) {
      const dur = Math.round((Date.now() - startedAt.current) / 1000);
      record({ data: {
        type: "respiration",
        score: Math.min(100, currentCycles * 20),
        duration_sec: Math.max(1, dur),
        detail: `${currentCycles} cycles`,
      }}).catch(() => {});
    }
  };

  const reset = () => {
    setRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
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
                onClick={() => stop(cycles)}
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
