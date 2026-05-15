import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useProfile } from "@/hooks/use-profile";
import { listMySessions } from "@/lib/sessions.functions";
import { Star, LogOut } from "lucide-react";
import mascot from "@/assets/mascot.png";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/mon-profil")({
  head: () => ({ meta: [{ title: "Parlami — Mon profil" }] }),
  component: MonProfil,
});

function MonProfil() {
  const nav = useNavigate();
  const { data: profile, authLoading } = useProfile();
  const fetchSessions = useServerFn(listMySessions);

  const sessionsQ = useQuery({
    queryKey: ["my-sessions"],
    enabled: !!profile,
    queryFn: () => fetchSessions(),
  });

  useEffect(() => {
    if (!authLoading && !profile) nav({ to: "/" });
  }, [authLoading, profile, nav]);

  const sessions = sessionsQ.data ?? [];
  const totalSessions = sessions.length;
  const avgScore = sessions.length ? Math.round(sessions.reduce((s: number, x: any) => s + x.score, 0) / sessions.length) : 0;
  const stars = profile?.stars ?? 0;
  const level = Math.floor(stars / 10) + 1;

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/" });
  };

  if (authLoading || !profile) return <div className="min-h-screen flex items-center justify-center">Chargement…</div>;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-background/70 border-b border-border">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/enfant" className="flex items-center gap-2">
            <img src={mascot} alt="" className="h-10 w-10 rounded-full bg-primary/20 p-1" />
            <span className="font-display font-bold text-lg">Parlami</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-sm font-semibold">
              <Star className="h-4 w-4 fill-primary text-primary" /> {stars} · Niv. {level}
            </span>
            <button onClick={logout} className="rounded-xl p-2 hover:bg-muted" title="Quitter">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-3xl bg-background p-6 shadow-soft">
          <h1 className="text-2xl font-bold">Mon profil</h1>
          <p className="mt-2 text-sm text-foreground/70">Bonjour {profile.display_name ?? ""}</p>

          <section className="mt-6 grid sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-muted/20 p-6 text-center">
              <p className="text-sm text-muted-foreground">Étoiles</p>
              <p className="text-3xl font-bold mt-2">{stars}</p>
            </div>
            <div className="rounded-2xl bg-muted/20 p-6 text-center">
              <p className="text-sm text-muted-foreground">Niveau</p>
              <p className="text-3xl font-bold mt-2">{level}</p>
            </div>
            <div className="rounded-2xl bg-muted/20 p-6 text-center">
              <p className="text-sm text-muted-foreground">Score moyen</p>
              <p className="text-3xl font-bold mt-2">{avgScore}/100</p>
            </div>
          </section>

          <section className="mt-6">
            <h3 className="font-bold mb-3">Dernières sessions</h3>
            {sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune session pour l'instant.</p>
            ) : (
              <ul className="divide-y divide-border">
                {sessions.slice(0, 20).map((s: any) => (
                  <li key={s.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{s.type}</p>
                      {s.detail && <p className="text-xs text-muted-foreground">{s.detail}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{s.score}/100</p>
                      <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString('fr-FR')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default MonProfil;
