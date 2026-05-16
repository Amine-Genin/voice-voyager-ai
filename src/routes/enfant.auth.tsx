import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/enfant/auth")({
  head: () => ({ meta: [{ title: "Parlami — Connexion enfant" }] }),
  component: ChildAuth,
});

function ChildAuth() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            data: { display_name: name || email.split("@")[0] },
            emailRedirectTo: window.location.origin + "/enfant",
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      nav({ to: "/enfant" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-warm px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-background p-8 shadow-pop">
        <Link to="/" className="flex items-center gap-2 justify-center mb-2">
          <img src={mascot} alt="" className="h-12 w-12 animate-float" />
          <span className="font-display font-bold text-lg">Parlami</span>
        </Link>

        <h1 className="text-center text-2xl font-bold mt-2">Espace enfant</h1>
        <p className="text-center text-sm text-muted-foreground mt-1">
          {mode === "login" ? "Connecte-toi pour jouer !" : "Crée ton compte pour commencer."}
        </p>

        <div className="mt-5 flex rounded-xl bg-muted p-1 gap-1">
          <button
            onClick={() => { setMode("login"); setError(null); }}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === "login" ? "bg-background shadow-soft" : "text-muted-foreground hover:text-foreground"}`}
          >
            Connexion
          </button>
          <button
            onClick={() => { setMode("signup"); setError(null); }}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === "signup" ? "bg-background shadow-soft" : "text-muted-foreground hover:text-foreground"}`}
          >
            Inscription
          </button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ton prénom"
              className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
            />
          )}
          <input
            type="email" required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            type="password" required minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mot de passe"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            disabled={loading}
            className="w-full rounded-xl bg-primary text-primary-foreground py-3 font-semibold shadow-soft disabled:opacity-60"
          >
            {loading ? "..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-1 text-center">
          <Link to="/parents" className="text-xs text-muted-foreground hover:text-foreground">Accès parents →</Link>
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">← Retour à l'accueil</Link>
        </div>
      </div>
    </div>
  );
}
