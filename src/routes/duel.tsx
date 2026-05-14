import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Swords, Users, Shuffle, Copy } from "lucide-react";
import { ensureChildSession } from "@/hooks/use-auth";
import { findOrCreateMatch, createMatch, joinByCode } from "@/lib/match.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/duel")({
  head: () => ({ meta: [{ title: "Parlami — Duel d'amis" }] }),
  component: () => <Lobby gameType="pronunciation" backTo="/enfant" title="Duel de prononciation" subtitle="Le plus rapide et le plus précis gagne !" />,
});

export function Lobby({ gameType, title, subtitle, backTo }: {
  gameType: "pronunciation" | "spell_duel";
  title: string;
  subtitle: string;
  backTo: string;
}) {
  const nav = useNavigate();
  const findMatch = useServerFn(findOrCreateMatch);
  const create = useServerFn(createMatch);
  const join = useServerFn(joinByCode);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hosted, setHosted] = useState<{ id: string; invite_code: string } | null>(null);

  const go = async (action: () => Promise<{ id: string; invite_code: string | null; status: string }>) => {
    setError(null); setBusy(true);
    try {
      await ensureChildSession();
      const room = await action();
      if (room.status === "waiting") {
        setHosted({ id: room.id, invite_code: room.invite_code ?? "" });
      } else {
        nav({ to: "/match/$roomId", params: { roomId: room.id } });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  if (hosted) {
    return <Waiting roomId={hosted.id} code={hosted.invite_code} onCancel={() => setHosted(null)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-warm">
      <main className="mx-auto max-w-2xl px-4 py-12">
        <Link to={backTo} className="text-sm text-foreground/70 hover:text-foreground">← Retour</Link>
        <div className="text-center mt-4">
          <Swords className="h-12 w-12 mx-auto" />
          <h1 className="mt-3 font-display text-4xl font-extrabold">{title}</h1>
          <p className="mt-2 text-foreground/70">{subtitle}</p>
        </div>

        <div className="mt-10 space-y-4">
          <button disabled={busy} onClick={() => go(() => findMatch({ data: { game_type: gameType } }))}
            className="w-full rounded-3xl bg-primary text-primary-foreground p-6 shadow-pop hover:scale-[1.01] transition disabled:opacity-50 text-left flex items-center gap-4">
            <Shuffle className="h-8 w-8" />
            <div>
              <p className="font-bold text-lg">Match aléatoire</p>
              <p className="text-sm opacity-90">Joue contre un autre enfant connecté</p>
            </div>
          </button>

          <button disabled={busy} onClick={() => go(() => create({ data: { game_type: gameType } }))}
            className="w-full rounded-3xl bg-background p-6 shadow-soft hover:shadow-pop transition disabled:opacity-50 text-left flex items-center gap-4">
            <Users className="h-8 w-8" />
            <div>
              <p className="font-bold text-lg">Créer une salle privée</p>
              <p className="text-sm text-foreground/70">Invite un ami avec un code</p>
            </div>
          </button>

          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <p className="font-bold mb-3">Rejoindre avec un code</p>
            <div className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 8))}
                placeholder="ABC123"
                className="flex-1 rounded-xl border border-border px-4 py-3 font-mono uppercase tracking-widest outline-none focus:ring-2 focus:ring-ring"/>
              <button disabled={busy || code.length < 4}
                onClick={() => go(() => join({ data: { code } }))}
                className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-50">Rejoindre</button>
            </div>
          </div>

          {error && <p className="text-center text-destructive">{error}</p>}
        </div>
      </main>
    </div>
  );
}

function Waiting({ roomId, code, onCancel }: { roomId: string; code: string; onCancel: () => void }) {
  const nav = useNavigate();
  const [copied, setCopied] = useState(false);

  // Subscribe to room changes
  if (typeof window !== "undefined") {
    import("@/integrations/supabase/client").then(({ supabase }) => {
      const ch = supabase.channel(`room-wait-${roomId}`)
        .on("postgres_changes", {
          event: "UPDATE", schema: "public", table: "match_rooms", filter: `id=eq.${roomId}`,
        }, (payload) => {
          const newRoom = payload.new as { status: string };
          if (newRoom.status === "playing") {
            nav({ to: "/match/$roomId", params: { roomId } });
          }
        }).subscribe();
      // No cleanup here — left to component unmount via React; simple guard:
      (window as Window & { __waitChannel?: { unsubscribe: () => void } }).__waitChannel?.unsubscribe();
      (window as Window & { __waitChannel?: typeof ch }).__waitChannel = ch;
    });
  }

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-warm px-4">
      <div className="rounded-3xl bg-background p-10 shadow-pop text-center max-w-md">
        <img src={mascot} alt="" className="h-20 w-20 mx-auto animate-float" />
        <h2 className="mt-4 text-2xl font-bold">En attente d'un joueur…</h2>
        <p className="mt-2 text-foreground/70">Partage ce code à un ami :</p>
        <button onClick={copy} className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-primary/30 px-6 py-4 font-mono text-3xl font-bold hover:bg-primary/40 transition">
          {code} <Copy className="h-5 w-5" />
        </button>
        {copied && <p className="mt-2 text-sm text-mint-foreground">Copié !</p>}
        <button onClick={onCancel} className="mt-6 text-sm text-muted-foreground hover:text-foreground">Annuler</button>
      </div>
    </div>
  );
}
