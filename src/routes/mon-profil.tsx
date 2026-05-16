import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useProfile } from "@/hooks/use-profile";
import { listMySessions } from "@/lib/sessions.functions";
import { Star, LogOut, Copy, Check, KeyRound, Users, Stethoscope } from "lucide-react";
import mascot from "@/assets/mascot.png";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/mon-profil")({
  head: () => ({ meta: [{ title: "Parlami — Mon profil" }] }),
  component: MonProfil,
});

function MonProfil() {
  const nav = useNavigate();
  const { data: profile, isLoading: profileLoading, isError: profileError } = useProfile();
  const fetchSessions = useServerFn(listMySessions);
  const [copied, setCopied] = useState(false);

  const sessionsQ = useQuery({
    queryKey: ["my-sessions"],
    enabled: !!profile,
    queryFn: () => fetchSessions(),
  });

  useEffect(() => {
    if (!profileLoading && !profileError && !profile) nav({ to: "/enfant/auth" });
  }, [profileLoading, profileError, profile, nav]);

  const sessions = sessionsQ.data ?? [];
  const avgScore = sessions.length ? Math.round(sessions.reduce((s: number, x: any) => s + x.score, 0) / sessions.length) : 0;
  const stars = profile?.stars ?? 0;
  const level = Math.floor(stars / 10) + 1;

  const copyCode = async () => {
    if (!profile?.child_code) return;
    await navigator.clipboard.writeText(profile.child_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/" });
  };

  if (profileLoading || !profile) return (
    <div className="min-h-screen flex items-center justify-center">
      <img src={mascot} alt="" className="h-16 w-16 animate-float" />
    </div>
  );

  if (profileError) return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-4">
      <p className="text-destructive text-sm">Impossible de charger le profil. Réessaie.</p>
      <button onClick={() => nav({ to: "/enfant" })} className="rounded-xl bg-primary text-primary-foreground px-5 py-2 font-semibold">Retour</button>
    </div>
  );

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

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">

        {/* Stats */}
        <div className="rounded-3xl bg-background p-6 shadow-soft">
          <h1 className="text-2xl font-bold">Mon profil</h1>
          <p className="mt-1 text-sm text-foreground/70">Bonjour {profile.display_name ?? ""} !</p>

          <section className="mt-6 grid sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-muted/20 p-6 text-center">
              <p className="text-sm text-muted-foreground">Étoiles</p>
              <p className="text-3xl font-bold mt-2">{stars} ⭐</p>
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
        </div>

        {/* Code de liaison */}
        <div className="rounded-3xl bg-background p-6 shadow-soft">
          <div className="flex items-center gap-2 mb-1">
            <KeyRound className="h-5 w-5 text-primary" />
            <h2 className="font-bold text-lg">Mon code de liaison</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Donne ce code à tes parents ou à ton thérapeute pour qu'ils puissent suivre tes progrès.
          </p>

          {profile.child_code ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex-1 rounded-2xl bg-primary/10 border-2 border-primary/30 px-6 py-4 text-center">
                  <span className="font-mono text-4xl font-extrabold tracking-[0.3em] text-primary">
                    {profile.child_code}
                  </span>
                </div>
                <button
                  onClick={copyCode}
                  className="rounded-2xl bg-primary text-primary-foreground p-4 shadow-soft hover:opacity-90 transition"
                  title="Copier le code"
                >
                  {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                </button>
              </div>

              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-muted/30 p-4 flex items-start gap-3">
                  <Users className="h-5 w-5 mt-0.5 text-secondary-foreground shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">Pour tes parents</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Ils entrent ce code dans leur espace parents pour voir tes sessions et télécharger ton rapport.
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl bg-muted/30 p-4 flex items-start gap-3">
                  <Stethoscope className="h-5 w-5 mt-0.5 text-sky-600 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">Pour ton thérapeute</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Il entre ce code dans son tableau de bord pour suivre ta progression et créer des alertes.
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Génération du code en cours…</p>
          )}
        </div>

        {/* Sessions */}
        <div className="rounded-3xl bg-background p-6 shadow-soft">
          <h3 className="font-bold mb-3">Dernières sessions</h3>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune session pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-border">
              {sessions.slice(0, 20).map((s: any) => (
                <li key={s.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-medium capitalize">{s.type}</p>
                    {s.detail && <p className="text-xs text-muted-foreground">{s.detail}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{s.score}/100</p>
                    <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString("fr-FR")}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

      </main>
    </div>
  );
}

export default MonProfil;
