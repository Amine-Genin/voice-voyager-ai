import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/doctor-auth")({
  head: () => ({ meta: [{ title: "Parlami — Connexion thérapeute" }] }),
  component: DoctorAuth,
});

function DoctorAuth() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name || email.split("@")[0],
              role: "doctor",
            },
            emailRedirectTo: window.location.origin + "/doctor",
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }

      nav({ to: "/doctor" });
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
          <img src={mascot} alt="" className="h-10 w-10" />
          <span className="font-display font-bold text-lg">Parlami</span>
        </Link>

        <h1 className="text-center text-2xl font-bold mt-2">Espace thérapeute</h1>
        <p className="text-center text-sm text-muted-foreground mt-1">
          {mode === "login"
            ? "Connectez-vous pour suivre vos patients."
            : "Créez votre compte thérapeute."}
        </p>

        <form onSubmit={submit} className="space-y-3 mt-6">
          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Votre nom"
              className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
          />

          <input
            type="password"
            required
            minLength={6}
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

        <p className="mt-4 text-center text-sm">
          {mode === "login" ? "Pas encore de compte ?" : "Déjà un compte ?"}{" "}
          <button
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="font-semibold text-primary underline-offset-2 hover:underline"
          >
            {mode === "login" ? "S'inscrire" : "Se connecter"}
          </button>
        </p>
      </div>
    </div>
  );
}
