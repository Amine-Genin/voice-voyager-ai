import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic, Wind, Sparkles, BarChart3, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { getStars, getLevel, getChildName, setChildName } from "@/lib/progress";
import hero from "@/assets/hero.jpg";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/")({
  component: Index,
});

const activities = [
  {
    to: "/jouer",
    icon: Mic,
    title: "Jeux de prononciation",
    desc: "Répète des mots avec Foxy et gagne des étoiles",
    bg: "bg-primary/30",
  },
  {
    to: "/respiration",
    icon: Wind,
    title: "Respiration magique",
    desc: "Souffle pour faire grandir la bulle de calme",
    bg: "bg-accent/40",
  },
  {
    to: "/compagnon",
    icon: Sparkles,
    title: "Discuter avec Foxy",
    desc: "Ton compagnon IA t'écoute et t'encourage",
    bg: "bg-secondary/40",
  },
  {
    to: "/parents",
    icon: BarChart3,
    title: "Espace parents",
    desc: "Suivre les progrès et statistiques",
    bg: "bg-sun/60",
  },
] as const;

function Index() {
  const [stars, setStars] = useState(0);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setStars(getStars());
    const n = getChildName();
    setName(n);
    if (!n) setEditing(true);
  }, []);

  const level = getLevel(stars);

  return (
    <div className="min-h-screen">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 pb-24">
        {/* Hero */}
        <section className="relative mt-6 sm:mt-10 overflow-hidden rounded-3xl shadow-soft bg-gradient-warm">
          <div className="grid sm:grid-cols-2 items-center gap-6 p-6 sm:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/70 px-3 py-1 text-xs font-medium text-foreground/80">
                <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                Niveau {level} · {stars} étoiles
              </span>
              <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold leading-tight">
                {name ? `Coucou ${name} !` : "Coucou !"}
                <br />
                Prêt·e à jouer avec Foxy ?
              </h1>
              <p className="mt-3 text-foreground/70 max-w-md">
                Des petits jeux pour mieux parler, respirer en douceur et
                t'amuser, à ton rythme.
              </p>

              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setChildName(name.trim());
                    setEditing(false);
                  }}
                  className="mt-5 flex gap-2"
                >
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ton prénom"
                    className="flex-1 rounded-xl bg-background/80 border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold shadow-soft hover:scale-[1.02] transition">
                    Go !
                  </button>
                </form>
              ) : (
                <div className="mt-5 flex gap-3">
                  <Link
                    to="/jouer"
                    className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold shadow-soft hover:scale-[1.02] transition"
                  >
                    Commencer à jouer
                  </Link>
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded-xl bg-background/70 px-5 py-3 font-medium hover:bg-background"
                  >
                    Changer mon prénom
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <img
                src={hero}
                alt="Enfants joyeux qui parlent"
                className="rounded-2xl w-full shadow-pop"
                width={1536}
                height={1024}
              />
              <img
                src={mascot}
                alt=""
                className="absolute -bottom-4 -left-4 h-24 w-24 sm:h-32 sm:w-32 animate-float drop-shadow-xl"
                width={128}
                height={128}
              />
            </div>
          </div>
        </section>

        {/* Activities */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-5">Choisis une activité</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {activities.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className={`group rounded-3xl ${a.bg} p-6 shadow-soft hover:shadow-pop hover:-translate-y-1 transition-all`}
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-background/70 p-3 group-hover:scale-110 transition-transform">
                    <a.icon className="h-7 w-7 text-foreground" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{a.title}</h3>
                    <p className="text-sm text-foreground/70 mt-1">{a.desc}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <p className="mt-12 text-center text-xs text-muted-foreground max-w-xl mx-auto">
          Parlami est un outil ludique d'entraînement. Il ne remplace pas le
          suivi d'un orthophoniste mais l'accompagne au quotidien.
        </p>
      </main>
    </div>
  );
}
