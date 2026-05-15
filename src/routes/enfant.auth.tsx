import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ensureChildSession } from "@/hooks/use-auth";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/enfant/auth")({
  head: () => ({ meta: [{ title: "Parlami — Entrée enfant" }] }),
  component: ChildAuth,
});

function ChildAuth() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await ensureChildSession(name || undefined);
      nav({ to: "/enfant" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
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

        <h1 className="text-center text-2xl font-bold mt-2">Entrée enfant</h1>
        <p className="text-center text-sm text-muted-foreground mt-1">Appuie sur Continuer pour jouer.</p>

        <form onSubmit={submit} className="space-y-3 mt-6">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ton prénom (optionnel)"
            className="w-full rounded-xl border border-border px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button disabled={loading} onClick={() => submit()}
            className="w-full rounded-xl bg-primary text-primary-foreground py-3 font-semibold shadow-soft disabled:opacity-60">
            {loading ? "..." : "Continuer en tant qu'enfant"}
          </button>
        </form>

        <Link to="/parents" className="mt-4 block text-center text-xs text-muted-foreground hover:text-foreground">Accès parents →</Link>
        <Link to="/" className="mt-2 block text-center text-xs text-muted-foreground hover:text-foreground">← Retour</Link>
      </div>
    </div>
  );
}
