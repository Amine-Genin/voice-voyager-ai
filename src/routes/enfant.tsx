import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Mic, Wind, Sparkles, Star, Swords, Wand2, LogOut, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import hero from "@/assets/hero.jpg";
import mascot from "@/assets/mascot.png";
import { ensureChildSession } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/enfant")({
  head: () => ({ meta: [{ title: "Parlami — Espace enfant" }] }),
  component: Enfant,
});

const activities = [
  { to: "/jouer", icon: Mic, title: "Jeux de prononciation", desc: "Répète des mots avec Foxy", bg: "bg-primary/30" },
  { to: "/respiration", icon: Wind, title: "Respiration magique", desc: "Souffle sur la bulle de calme", bg: "bg-accent/40" },
  { to: "/duel", icon: Swords, title: "Duel d'amis", desc: "Affronte un ami à la prononciation", bg: "bg-sun/60" },
  { to: "/sortileges", icon: Wand2, title: "Duel de sortilèges", desc: "Lance des sorts en parlant", bg: "bg-secondary/40" },
  { to: "/compagnon", icon: Sparkles, title: "Discuter avec Foxy", desc: "Ton compagnon IA t'écoute", bg: "bg-mint/40" },
] as const;

function Enfant() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const { data: profile, refetch } = useProfile();

  useEffect(() => {
    ensureChildSession().then(() => setReady(true)).catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (profile && !profile.display_name) {
      setEditing(true);
    }
  }, [profile]);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await supabase.from("profiles").update({ display_name: draftName.trim() }).eq("id", profile.id);
    await refetch();
    setEditing(false);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/" });
  };

  if (!ready) return <FullLoader />;

  const stars = profile?.stars ?? 0;
  const level = Math.floor(stars / 10) + 1;
  const name = profile?.display_name ?? "";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-background/70 border-b border-border">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/enfant" className="flex items-center gap-2">
            <img src={mascot} alt="" className="h-10 w-10 rounded-full bg-primary/20 p-1" />
            <span className="font-display font-bold text-lg">Parlami</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-primary/20 px-3 py-1 text-xs font-semibold">
              <Star className="h-3.5 w-3.5 fill-primary text-primary" /> {stars} · Niv. {level}
            </span>
            {profile?.child_code && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-mono font-semibold">
                <KeyRound className="h-3 w-3" /> {profile.child_code}
              </span>
            )}
            <button onClick={logout} className="rounded-xl p-2 hover:bg-muted" title="Quitter">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24">
        <section className="relative mt-6 sm:mt-10 overflow-hidden rounded-3xl shadow-soft bg-gradient-warm">
          <div className="grid sm:grid-cols-2 items-center gap-6 p-6 sm:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/70 px-3 py-1 text-xs font-medium">
                <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                Niveau {level} · {stars} étoiles
              </span>
              <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold leading-tight">
                {name ? `Coucou ${name} !` : "Coucou !"}<br />Prêt·e à jouer ?
              </h1>
              {editing ? (
                <form onSubmit={saveName} className="mt-5 flex gap-2">
                  <input
                    autoFocus value={draftName} onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Ton prénom"
                    className="flex-1 rounded-xl bg-background/80 border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold shadow-soft">Go !</button>
                </form>
              ) : (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link to="/jouer" className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold shadow-soft hover:scale-[1.02] transition">
                    Commencer à jouer
                  </Link>
                  <button onClick={() => { setDraftName(name); setEditing(true); }}
                    className="rounded-xl bg-background/70 px-5 py-3 font-medium hover:bg-background">
                    Changer mon prénom
                  </button>
                </div>
              )}
              {profile?.child_code && !profile.parent_id && (
                <p className="mt-4 text-sm text-foreground/70">
                  Donne ce code à tes parents pour qu'ils suivent tes progrès :
                  <span className="ml-2 font-mono font-bold text-base">{profile.child_code}</span>
                </p>
              )}
            </div>
            <div className="relative">
              <img src={hero} alt="" className="rounded-2xl w-full shadow-pop" />
              <img src={mascot} alt="" className="absolute -bottom-4 -left-4 h-24 w-24 sm:h-32 sm:w-32 animate-float drop-shadow-xl" />
            </div>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-5">Choisis une activité</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activities.map((a) => (
              <Link key={a.to} to={a.to}
                className={`group rounded-3xl ${a.bg} p-6 shadow-soft hover:shadow-pop hover:-translate-y-1 transition-all`}>
                <div className="rounded-2xl bg-background/70 p-3 inline-block group-hover:scale-110 transition-transform">
                  <a.icon className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-bold text-lg">{a.title}</h3>
                <p className="text-sm text-foreground/70 mt-1">{a.desc}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function FullLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <img src={mascot} alt="" className="h-16 w-16 animate-float" />
    </div>
  );
}
