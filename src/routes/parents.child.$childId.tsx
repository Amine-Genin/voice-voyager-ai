import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listMyChildren } from "@/lib/parent.functions";
import { listChildSessions } from "@/lib/sessions.functions";
import mascot from "@/assets/mascot.png";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/parents/child/$childId")({
  head: () => ({ meta: [{ title: "Parlami — Vue enfant (aperçu parent)" }] }),
  component: ParentsChildPreview,
});

function ParentsChildPreview({ params }: { params: { childId: string } }) {
  const nav = useNavigate();
  const fetchChildren = useServerFn(listMyChildren);
  const fetchSessions = useServerFn(listChildSessions);
  const [child, setChild] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);

  const childrenQ = useQuery({ queryKey: ["children-preview"], queryFn: () => fetchChildren() });

  useEffect(() => {
    if (childrenQ.data) {
      const found = childrenQ.data.find((c: any) => c.id === params.childId);
      if (!found) {
        nav({ to: "/parents" });
        return;
      }
      setChild(found);
      (async () => {
        try {
          const rows = await fetchSessions({ data: { child_id: params.childId } });
          setSessions(rows ?? []);
        } catch (e) {
          console.error(e);
        }
      })();
    }
  }, [childrenQ.data, params.childId]);

  if (!child) return <div className="min-h-screen flex items-center justify-center"><img src={mascot} alt="" className="h-16 w-16 animate-float"/></div>;

  const totalSessions = sessions.length;
  const avgScore = sessions.length ? Math.round(sessions.reduce((s, x) => s + x.score, 0) / sessions.length) : 0;

  const last7 = Array.from({ length: 7 }).map((_, i) => ({ day: i.toString(), count: 0 }));

  return (
    <div className="min-h-screen">
      <header className="bg-background border-b border-border">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <Link to="/parents" className="flex items-center gap-2">
            <img src={mascot} alt="" className="h-9 w-9" />
            <span className="font-display font-bold">Parlami · Aperçu enfant</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="rounded-3xl bg-background p-6 shadow-soft mb-6">
          <h2 className="font-bold text-lg">Aperçu — {child.display_name}</h2>
          <p className="text-sm text-muted-foreground">Vue en lecture seule du tableau enfant (accessible aux parents).</p>
        </section>

        <section className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <p className="text-sm text-muted-foreground">Sessions totales</p>
            <p className="text-3xl font-bold mt-2">{totalSessions}</p>
          </div>
          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <p className="text-sm text-muted-foreground">Score moyen</p>
            <p className="text-3xl font-bold mt-2">{avgScore}/100</p>
          </div>
          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <p className="text-sm text-muted-foreground">Thérapeute</p>
            <p className="text-3xl font-bold mt-2">{child.doctor?.display_name ?? '—'}</p>
          </div>
        </section>

        <section className="rounded-3xl bg-background p-6 shadow-soft mt-6">
          <h3 className="font-bold mb-4">Dernières sessions</h3>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune session pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-border">
              {sessions.map((s) => (
                <li key={s.id} className="py-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{s.type}</p>
                    {s.detail && <p className="text-xs text-muted-foreground truncate">{s.detail}</p>}
                  </div>
                  <span className="text-sm font-semibold">{s.score}/100</span>
                  <span className="text-xs text-muted-foreground w-20 text-right">{new Date(s.created_at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
