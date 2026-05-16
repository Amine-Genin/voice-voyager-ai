import { createFileRoute, Link } from "@tanstack/react-router";
import { Baby, Users, Heart, Stethoscope } from "lucide-react";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parlami — Mieux parler en s'amusant" },
      { name: "description", content: "Une plateforme ludique IA pour aider les enfants à mieux parler. Espace enfant et espace parents." },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  return (
    <div className="min-h-screen bg-gradient-warm">
      <main className="mx-auto max-w-5xl px-4 py-12 sm:py-20">
        <div className="text-center">
          <img src={mascot} alt="Foxy" className="mx-auto h-24 w-24 animate-float drop-shadow-xl" />
          <h1 className="mt-4 font-display text-5xl sm:text-6xl font-extrabold tracking-tight">
            Parlami
          </h1>
          <p className="mt-3 text-lg text-foreground/70 max-w-xl mx-auto">
            L'assistant IA qui aide les enfants à parler avec confiance, en jouant.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-5">
          <Link
            to="/enfant/auth"
            className="group rounded-3xl bg-background p-8 shadow-soft hover:shadow-pop hover:-translate-y-1 transition-all"
          >
            <div className="rounded-2xl bg-primary/30 p-4 inline-block group-hover:scale-110 transition-transform">
              <Baby className="h-10 w-10" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">Je suis un enfant</h2>
            <p className="mt-2 text-foreground/70">
              Joue, prononce, respire et défie tes amis. Foxy t'attend !
            </p>
            <span className="mt-5 inline-block font-semibold text-primary">Commencer →</span>
          </Link>

          <Link
            to="/parents/auth"
            className="group rounded-3xl bg-background p-8 shadow-soft hover:shadow-pop hover:-translate-y-1 transition-all"
          >
            <div className="rounded-2xl bg-secondary/40 p-4 inline-block group-hover:scale-110 transition-transform">
              <Users className="h-10 w-10" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">Espace parents</h2>
            <p className="mt-2 text-foreground/70">
              Suivez les progrès de votre enfant, ses scores et ses sessions.
            </p>
            <span className="mt-5 inline-block font-semibold text-secondary-foreground">Connexion →</span>
          </Link>

          <Link
            to="/doctor-auth"
            className="group rounded-3xl bg-background p-8 shadow-soft hover:shadow-pop hover:-translate-y-1 transition-all"
          >
            <div className="rounded-2xl bg-sky-100 p-4 inline-block group-hover:scale-110 transition-transform">
              <Stethoscope className="h-10 w-10" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">Espace thérapeute</h2>
            <p className="mt-2 text-foreground/70">
              Suivez les enfants, leur progression, alertes 2 mois et rapports PDF de séances.
            </p>
            <span className="mt-5 inline-block font-semibold text-sky-700">Connexion →</span>
          </Link>
        </div>

        <p className="mt-12 text-center text-xs text-muted-foreground max-w-xl mx-auto inline-flex items-center gap-1.5 justify-center w-full">
          <Heart className="h-3.5 w-3.5" />
          Outil ludique d'entraînement. Ne remplace pas un suivi orthophonique.
        </p>
      </main>
    </div>
  );
}
