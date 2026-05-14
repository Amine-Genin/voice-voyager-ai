import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/parents/auth")({
  head: () => ({ meta: [{ title: "Parlami — Connexion parents" }] }),
  component: ParentsAuth,
});

function ParentsAuth() {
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
            emailRedirectTo: window.location.origin + "/parents",
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      nav({ to: "/parents" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setError(null);
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/parents",
    });
    if (r.error) setError(r.error.message);
    else if (!r.redirected) nav({ to: "/parents" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-warm px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-background p-8 shadow-pop">
        <Link to="/" className="flex items-center gap-2 justify-center mb-2">
          <img src={mascot} alt="" className="h-10 w-10" />
          <span className="font-display font-bold text-lg">Parlami</span>
        </Link>
        <h1 className="text-center text-2xl font-bold mt-2">Espace parents</h1>
        <p className="text-center text-sm text-muted-foreground mt-1">
          {mode === "login" ? "Connectez-vous pour suivre les progrès." : "Créez votre compte parent."}
        </p>

        <button onClick={google}
          className="mt-6 w-full rounded-xl border border-border bg-background hover:bg-muted py-3 font-medium flex items-center justify-center gap-2">
          <svg className="h-5 w-5" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.1 29.3 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.8 0 5.4 1 7.4 2.8l5.7-5.7C33.5 6.5 29 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5c10.8 0 19.5-8.7 19.5-19.5 0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c2.8 0 5.4 1 7.4 2.8l5.7-5.7C33.5 6.5 29 4.5 24 4.5 16.3 4.5 9.6 8.6 6.3 14.7z"/><path fill="#4CAF50" d="M24 43.5c5 0 9.4-1.9 12.7-5l-5.9-5C29 34.7 26.6 35.5 24 35.5c-5.3 0-9.7-2.9-11.3-7l-6.5 5C9.5 39.4 16.2 43.5 24 43.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4-4 5.5l5.9 5C40.9 35.4 43.5 30.1 43.5 24c0-1.3-.1-2.3-.4-3.5z"/></svg>
          Continuer avec Google
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex-1 h-px bg-border"></div>OU<div className="flex-1 h-px bg-border"></div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre prénom"
              className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
          )}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-primary text-primary-foreground py-3 font-semibold shadow-soft disabled:opacity-60">
            {loading ? "..." : (mode === "login" ? "Se connecter" : "Créer mon compte")}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          {mode === "login" ? "Pas encore de compte ?" : "Déjà un compte ?"}{" "}
          <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="font-semibold text-primary underline-offset-2 hover:underline">
            {mode === "login" ? "S'inscrire" : "Se connecter"}
          </button>
        </p>
        <Link to="/" className="mt-2 block text-center text-xs text-muted-foreground hover:text-foreground">← Retour</Link>
      </div>
    </div>
  );
}
