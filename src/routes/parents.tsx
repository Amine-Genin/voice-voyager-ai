import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mic, Wind, Sparkles, Star, Trophy, Trash2 } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { getSessions, getStars, getLevel, type SessionEntry } from "@/lib/progress";

export const Route = createFileRoute("/parents")({
  component: ParentsPage,
});

const TYPE_META = {
  prononciation: { label: "Prononciation", icon: Mic, color: "bg-primary/30" },
  respiration: { label: "Respiration", icon: Wind, color: "bg-accent/40" },
  compagnon: { label: "Compagnon", icon: Sparkles, color: "bg-secondary/40" },
} as const;

function ParentsPage() {
  const [sessions, setSessions] = useState<SessionEntry[]>([]);
  const [stars, setStars] = useState(0);

  useEffect(() => {
    setSessions(getSessions());
    setStars(getStars());
  }, []);

  const total = sessions.length;
  const avg = total
    ? Math.round(sessions.reduce((s, x) => s + x.score, 0) / total)
    : 0;
  const totalMin = Math.round(
    sessions.reduce((s, x) => s + x.durationSec, 0) / 60,
  );
  const byType = (t: SessionEntry["type"]) =>
    sessions.filter((s) => s.type === t).length;

  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const count = sessions.filter((s) => s.date.slice(0, 10) === key).length;
    return { key, label: d.toLocaleDateString("fr-FR", { weekday: "short" }), count };
  });
  const maxCount = Math.max(1, ...last7.map((d) => d.count));

  return (
    <div className="min-h-screen">
      <AppNav />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">Espace parents</h1>
            <p className="text-muted-foreground mt-1">
              Suivez les progrès de votre enfant au quotidien.
            </p>
          </div>
          <button
            onClick={() => {
              if (!confirm("Effacer tout l'historique ?")) return;
              localStorage.removeItem("parlami:sessions");
              localStorage.removeItem("parlami:stars");
              setSessions([]);
              setStars(0);
            }}
            className="text-sm inline-flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Réinitialiser
          </button>
        </div>

        {/* KPIs */}
        <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Kpi label="Niveau" value={getLevel(stars)} icon={Trophy} accent="bg-sun/60" />
          <Kpi label="Étoiles" value={stars} icon={Star} accent="bg-primary/30" />
          <Kpi label="Sessions" value={total} icon={Sparkles} accent="bg-secondary/40" />
          <Kpi label="Score moyen" value={`${avg}/100`} icon={Mic} accent="bg-accent/40" />
        </section>

        {/* Activity */}
        <section className="mt-6 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-3xl bg-card p-6 shadow-soft">
            <h2 className="font-bold text-lg">Activité — 7 derniers jours</h2>
            <div className="mt-6 flex items-end justify-between gap-2 h-40">
              {last7.map((d) => (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-lg bg-gradient-warm"
                    style={{ height: `${(d.count / maxCount) * 100}%`, minHeight: 4 }}
                    title={`${d.count} sessions`}
                  />
                  <span className="text-xs text-muted-foreground capitalize">
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Temps total d'entraînement : {totalMin} min
            </p>
          </div>

          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <h2 className="font-bold text-lg">Répartition</h2>
            <ul className="mt-4 space-y-3">
              {(Object.keys(TYPE_META) as Array<keyof typeof TYPE_META>).map((t) => {
                const m = TYPE_META[t];
                const c = byType(t);
                return (
                  <li key={t} className="flex items-center gap-3">
                    <div className={`rounded-xl p-2 ${m.color}`}>
                      <m.icon className="h-4 w-4" />
                    </div>
                    <span className="flex-1 text-sm">{m.label}</span>
                    <span className="font-semibold text-sm">{c}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* History */}
        <section className="mt-6 rounded-3xl bg-card p-6 shadow-soft">
          <h2 className="font-bold text-lg">Historique récent</h2>
          {sessions.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Aucune session pour le moment. Lancez une activité depuis l'accueil.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {sessions.slice(0, 15).map((s) => {
                const m = TYPE_META[s.type];
                return (
                  <li key={s.id} className="py-3 flex items-center gap-3">
                    <div className={`rounded-xl p-2 ${m.color}`}>
                      <m.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {m.label}
                        {s.detail && (
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            — {s.detail}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(s.date).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    <span className="text-sm font-bold">{s.score}/100</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function Kpi({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <div className={`inline-flex rounded-xl p-2 ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
      <p className="text-3xl font-display font-bold mt-1">{value}</p>
    </div>
  );
}
