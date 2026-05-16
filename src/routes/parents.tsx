import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { LogOut, KeyRound, Plus, Star, Trophy, Activity, Mic, Wind, Sparkles, Swords, Wand2, FileDown } from "lucide-react";
import { generateChildReport } from "@/lib/report";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { listMyChildren, linkChildByCode } from "@/lib/parent.functions";
import { linkChildToDoctorByEmail } from "@/lib/parent.functions";
import { listChildSessions } from "@/lib/sessions.functions";
import { supabase } from "@/integrations/supabase/client";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/parents")({
  head: () => ({ meta: [{ title: "Parlami — Tableau de bord parents" }] }),
  component: ParentsDashboard,
});

const TYPE_META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  prononciation: { label: "Prononciation", icon: Mic, color: "bg-primary/30" },
  respiration: { label: "Respiration", icon: Wind, color: "bg-accent/40" },
  compagnon: { label: "Compagnon", icon: Sparkles, color: "bg-mint/40" },
  duel: { label: "Duel", icon: Swords, color: "bg-sun/60" },
  sortilege: { label: "Sortilèges", icon: Wand2, color: "bg-secondary/40" },
};

function ParentsDashboard() {
  const nav = useNavigate();
  const { user, loading } = useAuth();
  const { data: profile } = useProfile();
  const fetchChildren = useServerFn(listMyChildren);
  const fetchSessions = useServerFn(listChildSessions);
  const linkChild = useServerFn(linkChildByCode);

  const [code, setCode] = useState("");
  const [linkErr, setLinkErr] = useState<string | null>(null);
  const [docEmail, setDocEmail] = useState("");
  const [docErr, setDocErr] = useState<string | null>(null);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user && profile?.role === "doctor") nav({ to: "/parents/auth" });
  }, [loading, user, nav]);

  const childrenQ = useQuery({
    queryKey: ["children", user?.id],
    enabled: !!user && profile?.role === "parent",
    queryFn: () => fetchChildren(),
  });

  useEffect(() => {
    if (childrenQ.data && childrenQ.data.length && !activeChildId) {
      setActiveChildId(childrenQ.data[0].id);
    }
  }, [childrenQ.data, activeChildId]);

  const sessionsQ = useQuery({
    queryKey: ["sessions", activeChildId],
    enabled: !!activeChildId,
    queryFn: () => fetchSessions({ data: { child_id: activeChildId! } }),
  });

  const sessions = sessionsQ.data ?? [];
  const totalSessions = sessions.length;
  const avgScore = sessions.length
    ? Math.round(sessions.reduce((s, x) => s + x.score, 0) / sessions.length)
    : 0;
  const totalMin = Math.round(sessions.reduce((s, x) => s + x.duration_sec, 0) / 60);

  const last7 = useMemo(() => {
    const days: { day: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("fr-FR", { weekday: "short" });
      const count = sessions.filter((s) => {
        const sd = new Date(s.created_at);
        return sd.toDateString() === d.toDateString();
      }).length;
      days.push({ day: key, count });
    }
    return days;
  }, [sessions]);

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkErr(null);
    try {
      await linkChild({ data: { code } });
      setCode("");
      childrenQ.refetch();
    } catch (e) {
      setLinkErr(e instanceof Error ? e.message : "Erreur");
    }
  };

  const submitDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocErr(null);
    if (!activeChildId) return setDocErr("Sélectionnez un enfant.");
    try {
      await linkChildToDoctorByEmail({ data: { child_id: activeChildId, doctor_email: docEmail } });
      setDocEmail("");
      childrenQ.refetch();
    } catch (e) {
      setDocErr(e instanceof Error ? e.message : "Erreur");
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/" });
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><img src={mascot} alt="" className="h-16 w-16 animate-float"/></div>;
  }

  if (!user) {
    return <Outlet />;
  }

  const activeChild = childrenQ.data?.find((c) => c.id === activeChildId);

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="bg-background border-b border-border">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={mascot} alt="" className="h-9 w-9" />
            <span className="font-display font-bold">Parlami · Parents</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{profile?.display_name ?? user.email}</span>
            <button onClick={logout} className="rounded-xl p-2 hover:bg-muted" title="Déconnexion">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <section className="rounded-3xl bg-background p-6 shadow-soft">
          <h2 className="font-bold text-lg flex items-center gap-2"><KeyRound className="h-5 w-5"/> Rattacher un enfant</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Demandez à votre enfant son code à 6 chiffres affiché sur son écran d'accueil.
          </p>
          <form onSubmit={submitCode} className="mt-4 flex gap-2 max-w-sm">
            <input
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456" inputMode="numeric"
              className="flex-1 rounded-xl border border-border px-4 py-3 font-mono text-center tracking-widest outline-none focus:ring-2 focus:ring-ring"
            />
            <button disabled={code.length !== 6} className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-50 inline-flex items-center gap-1">
              <Plus className="h-4 w-4"/> Lier
            </button>
          </form>
          {linkErr && <p className="mt-2 text-sm text-destructive">{linkErr}</p>}
        </section>

        <section className="rounded-3xl bg-background p-6 shadow-soft">
          <h2 className="font-bold text-lg flex items-center gap-2"><KeyRound className="h-5 w-5"/> Rattacher un·e thérapeute</h2>
          <p className="text-sm text-muted-foreground mt-1">Entrez l'email du thérapeute pour rattacher l'enfant sélectionné.</p>
          <form onSubmit={submitDoctor} className="mt-4 flex gap-2 max-w-sm">
            <input value={docEmail} onChange={(e) => setDocEmail(e.target.value)} placeholder="therapeute@example.com"
              className="flex-1 rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
            <button disabled={!docEmail || !activeChildId} className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-50">Rattacher</button>
          </form>
          {docErr && <p className="mt-2 text-sm text-destructive">{docErr}</p>}
        </section>

        {childrenQ.data && childrenQ.data.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2">
              {childrenQ.data.map((c) => (
                <div key={c.id} className="inline-flex items-center gap-2">
                  <button onClick={() => setActiveChildId(c.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      activeChildId === c.id ? "bg-primary text-primary-foreground shadow-soft" : "bg-background hover:bg-muted"
                    }`}>
                    <div className="flex items-center gap-2">
                      <span>{c.display_name ?? "Enfant"} · {c.stars} ⭐</span>
                      {(Array.isArray(c.doctor) ? c.doctor[0]?.display_name : (c.doctor as any)?.display_name) && (
                        <span className="text-xs text-muted-foreground ml-2">Thérapeute: {Array.isArray(c.doctor) ? c.doctor[0]?.display_name : (c.doctor as any)?.display_name}</span>
                      )}
                    </div>
                  </button>
                  <Link to="/parents/child/$childId" params={{ childId: c.id }} className="text-xs text-primary underline">Voir comme enfant</Link>
                </div>
              ))}
            </div>

            <section className="grid sm:grid-cols-3 gap-4">
              <Stat icon={Activity} label="Sessions totales" value={totalSessions} />
              <Stat icon={Star} label="Score moyen" value={`${avgScore}/100`} />
              <Stat icon={Trophy} label="Temps cumulé" value={`${totalMin} min`} />
            </section>

            <section className="rounded-3xl bg-background p-6 shadow-soft">
              <h3 className="font-bold mb-4">Activité des 7 derniers jours</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7}>
                    <XAxis dataKey="day" stroke="oklch(0.5 0.04 280)" fontSize={12}/>
                    <YAxis stroke="oklch(0.5 0.04 280)" fontSize={12} allowDecimals={false}/>
                    <Bar dataKey="count" fill="oklch(0.82 0.12 55)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-3xl bg-background p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-bold">Dernières sessions de {activeChild?.display_name ?? ""}</h3>
                <button
                  onClick={() => activeChild && generateChildReport({
                    childName: activeChild.display_name ?? "Enfant",
                    parentName: profile?.display_name ?? user.email ?? "Parent",
                    stars: activeChild.stars ?? 0,
                    sessions,
                  })}
                  disabled={!activeChild}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow-soft hover:opacity-90 disabled:opacity-50"
                >
                  <FileDown className="h-4 w-4" /> Télécharger le rapport PDF
                </button>
              </div>
              {sessions.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune session pour l'instant.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {sessions.slice(0, 20).map((s) => {
                    const meta = TYPE_META[s.type] ?? TYPE_META.prononciation;
                    const Icon = meta.icon;
                    return (
                      <li key={s.id} className="py-3 flex items-center gap-3">
                        <div className={`rounded-xl ${meta.color} p-2`}><Icon className="h-4 w-4"/></div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium">{meta.label}</p>
                          {s.detail && <p className="text-xs text-muted-foreground truncate">{s.detail}</p>}
                        </div>
                        <span className="text-sm font-semibold">{s.score}/100</span>
                        <span className="text-xs text-muted-foreground w-20 text-right">
                          {new Date(s.created_at).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        ) : (
          <div className="rounded-3xl bg-background p-10 text-center shadow-soft">
            <p className="text-muted-foreground">Aucun enfant rattaché. Saisissez son code ci-dessus pour commencer.</p>
          </div>
        )}
      </main>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-background p-6 shadow-soft">
      <Icon className="h-5 w-5 text-muted-foreground" />
      <p className="text-sm text-muted-foreground mt-2">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
}
