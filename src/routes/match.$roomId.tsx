import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Volume2, Trophy, Heart, Home, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ensureChildSession } from "@/hooks/use-auth";
import { isSpeechSupported, listenOnce, similarity, speak } from "@/lib/speech";
import { submitWord, castSpell, leaveMatch } from "@/lib/match.functions";
import { recordSession } from "@/lib/sessions.functions";
import { SPELLS, pickWord } from "@/lib/words";
import mascot from "@/assets/mascot.png";

type Room = {
  id: string;
  game_type: "pronunciation" | "spell_duel";
  host_id: string;
  guest_id: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  current_word: string | null;
  round: number;
  total_rounds: number;
  host_score: number;
  guest_score: number;
  host_hp: number;
  guest_hp: number;
  turn_user_id: string | null;
  winner_id: string | null;
};

type EventRow = {
  id: string;
  user_id: string;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
};

export const Route = createFileRoute("/match/$roomId")({
  head: () => ({ meta: [{ title: "Parlami — Match en cours" }] }),
  component: MatchPage,
});

function MatchPage() {
  const { roomId } = Route.useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [room, setRoom] = useState<Room | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  // Ensure session exists
  useEffect(() => { ensureChildSession().catch(() => {}); }, []);

  // Initial load + realtime
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: r, error: e } = await supabase
        .from("match_rooms").select("*").eq("id", roomId).single();
      if (e || !r) { setError("Salle introuvable"); return; }
      if (cancelled) return;
      setRoom(r as Room);
      const ids = [r.host_id, r.guest_id].filter(Boolean) as string[];
      if (ids.length) {
        const { data: profs } = await supabase
          .from("profiles").select("id, display_name").in("id", ids);
        const map: Record<string, string> = {};
        (profs ?? []).forEach((p) => { map[p.id] = p.display_name ?? "Joueur"; });
        setProfiles(map);
      }
      const { data: evs } = await supabase
        .from("match_events").select("*").eq("room_id", roomId).order("created_at");
      setEvents((evs ?? []) as EventRow[]);
    })();
    const ch = supabase.channel(`match-${roomId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "match_rooms", filter: `id=eq.${roomId}` },
        (p) => setRoom((prev) => ({ ...(prev ?? {} as Room), ...(p.new as Room) })))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "match_events", filter: `room_id=eq.${roomId}` },
        (p) => setEvents((prev) => [...prev, p.new as EventRow]))
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [roomId]);

  if (error) return <Center>{error}<HomeBtn/></Center>;
  if (!room || !user) return <Center><img src={mascot} alt="" className="h-16 w-16 animate-float"/></Center>;

  const isHost = room.host_id === user.id;
  const myName = profiles[user.id] ?? "Toi";
  const otherId = isHost ? room.guest_id : room.host_id;
  const otherName = otherId ? (profiles[otherId] ?? "Adversaire") : "—";

  if (room.status === "finished" || room.status === "abandoned") {
    const won = room.winner_id === user.id;
    const tie = !room.winner_id;
    return <Finish room={room} myName={myName} otherName={otherName} won={won} tie={tie} userId={user.id} isHost={isHost} />;
  }

  if (room.game_type === "pronunciation") {
    return <PronunciationGame room={room} userId={user.id} isHost={isHost} myName={myName} otherName={otherName} events={events} />;
  }
  return <SpellGame room={room} userId={user.id} isHost={isHost} myName={myName} otherName={otherName} events={events} />;
}

/* ============================ PRONUNCIATION ============================ */
function PronunciationGame({ room, userId, isHost, myName, otherName, events }: {
  room: Room; userId: string; isHost: boolean; myName: string; otherName: string; events: EventRow[];
}) {
  const submit = useServerFn(submitWord);
  const [listening, setListening] = useState(false);
  const [last, setLast] = useState<{ score: number; transcript: string } | null>(null);
  const [supported] = useState(isSpeechSupported());
  const myScore = isHost ? room.host_score : room.guest_score;
  const oppScore = isHost ? room.guest_score : room.host_score;
  const word = room.current_word ?? "";

  // Have I already submitted this word?
  const mySubmittedThisRound = events.some((e) =>
    e.user_id === userId && e.type === "word_attempt" &&
    (e.payload as { word?: string })?.word === word,
  );

  const tryListen = async () => {
    setListening(true); setLast(null);
    try {
      const r = await listenOnce("fr-FR");
      const score = Math.round(similarity(r.transcript, word) * 100);
      setLast({ score, transcript: r.transcript });
      await submit({ data: { room_id: room.id, score, transcript: r.transcript } });
    } catch (e) {
      setLast({ score: 0, transcript: e instanceof Error ? e.message : "Erreur" });
    } finally {
      setListening(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <main className="mx-auto max-w-3xl px-4 py-8">
        <ScoreBar leftName={myName} leftScore={myScore} rightName={otherName} rightScore={oppScore} round={room.round} total={room.total_rounds} unit="pts"/>
        <section className="mt-8 rounded-3xl bg-background p-8 sm:p-12 text-center shadow-soft">
          <p className="text-sm font-medium text-foreground/70">Manche {room.round} · Prononce :</p>
          <h2 className="mt-3 font-display text-5xl sm:text-6xl font-extrabold tracking-tight">{word}</h2>
          <button onClick={() => speak(word)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-muted px-5 py-2.5 text-sm font-medium hover:bg-muted/70">
            <Volume2 className="h-4 w-4"/> Écouter
          </button>
          <div className="mt-8 flex justify-center">
            <button onClick={tryListen} disabled={!supported || listening || mySubmittedThisRound}
              className={`relative h-28 w-28 rounded-full bg-primary text-primary-foreground shadow-pop flex items-center justify-center hover:scale-105 transition disabled:opacity-50 ${listening ? "animate-pulse" : ""}`}>
              <Mic className="h-12 w-12"/>
              {listening && <span className="absolute inset-0 rounded-full ring-8 ring-primary/30 animate-ping"/>}
            </button>
          </div>
          <p className="mt-3 text-sm text-foreground/70">
            {mySubmittedThisRound ? "✓ En attente de l'adversaire…" : (listening ? "Je t'écoute…" : "Touche le micro et parle !")}
          </p>
          {last && (
            <p className="mt-3 text-sm">Tu as dit : <em>"{last.transcript}"</em> · <strong>+{last.score} pts</strong></p>
          )}
          {!supported && <p className="mt-3 text-sm text-destructive">Reconnaissance vocale non supportée. Utilise Chrome.</p>}
        </section>
        <EventLog events={events.slice(-5)} userId={userId} otherName={otherName} myName={myName}/>
      </main>
    </div>
  );
}

/* ============================ SPELL DUEL ============================ */
function SpellGame({ room, userId, isHost, myName, otherName, events }: {
  room: Room; userId: string; isHost: boolean; myName: string; otherName: string; events: EventRow[];
}) {
  const cast = useServerFn(castSpell);
  const [listening, setListening] = useState(false);
  const [hit, setHit] = useState<"me" | "opp" | null>(null);
  const myHp = isHost ? room.host_hp : room.guest_hp;
  const oppHp = isHost ? room.guest_hp : room.host_hp;
  const myTurn = room.turn_user_id === userId;

  // Pick a spell deterministically per round so both players see same one
  const spellRef = useRef<{ round: number; spell: typeof SPELLS[number] }>({ round: 0, spell: SPELLS[0] });
  if (spellRef.current.round !== room.round) {
    spellRef.current = { round: room.round, spell: pickWord(SPELLS) };
  }
  const spell = spellRef.current.spell;

  // Flash on damage event
  useEffect(() => {
    const last = events[events.length - 1];
    if (!last || last.type !== "spell_cast") return;
    const dmg = (last.payload as { damage?: number }).damage ?? 0;
    if (dmg <= 0) return;
    setHit(last.user_id === userId ? "opp" : "me");
    const t = setTimeout(() => setHit(null), 600);
    return () => clearTimeout(t);
  }, [events, userId]);

  const tryCast = async () => {
    if (!myTurn) return;
    setListening(true);
    try {
      const r = await listenOnce("fr-FR");
      const sim = similarity(r.transcript, spell.name);
      const success = sim >= 0.65;
      await cast({ data: { room_id: room.id, spell: spell.name, success, similarity: sim } });
    } catch {
      await cast({ data: { room_id: room.id, spell: spell.name, success: false, similarity: 0 } });
    } finally {
      setListening(false);
    }
  };

  return (
    <div className={`min-h-screen relative overflow-hidden bg-gradient-to-b from-secondary/40 via-background to-primary/30 transition-colors ${hit === "me" ? "animate-shake" : ""}`}>
      {hit && (
        <div className={`absolute inset-0 pointer-events-none ${hit === "opp" ? "bg-mint/40" : "bg-destructive/30"} animate-flash`}/>
      )}
      <main className="mx-auto max-w-3xl px-4 py-8 relative">
        <div className="grid grid-cols-2 gap-4">
          <PlayerCard name={myName} hp={myHp} side="left" active={myTurn} />
          <PlayerCard name={otherName} hp={oppHp} side="right" active={!myTurn} />
        </div>

        <section className="mt-8 rounded-3xl bg-background/90 backdrop-blur p-8 text-center shadow-pop">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Tour {room.round}</p>
          <p className="mt-2 text-sm font-semibold">{myTurn ? "🔮 À toi de lancer le sort" : `⏳ ${otherName} lance un sort…`}</p>
          <div className="mt-6 text-7xl">{spell.emoji}</div>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl font-extrabold">{spell.name}</h2>
          <p className="mt-2 text-sm text-foreground/70">Dégâts : {spell.damage} · Prononce-le clairement !</p>
          <button onClick={() => speak(spell.name)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm hover:bg-muted/70">
            <Volume2 className="h-4 w-4"/> Écouter
          </button>
          <div className="mt-6 flex justify-center">
            <button disabled={!myTurn || listening} onClick={tryCast}
              className={`relative h-24 w-24 rounded-full bg-primary text-primary-foreground shadow-pop flex items-center justify-center hover:scale-105 transition disabled:opacity-40 ${listening ? "animate-pulse" : ""}`}>
              {listening ? <Zap className="h-10 w-10"/> : <Mic className="h-10 w-10"/>}
              {listening && <span className="absolute inset-0 rounded-full ring-8 ring-primary/30 animate-ping"/>}
            </button>
          </div>
        </section>

        <EventLog events={events.slice(-5)} userId={userId} otherName={otherName} myName={myName}/>
      </main>
    </div>
  );
}

function PlayerCard({ name, hp, side, active }: { name: string; hp: number; side: "left" | "right"; active: boolean }) {
  const pct = Math.max(0, Math.min(100, hp));
  return (
    <div className={`rounded-3xl bg-background/90 backdrop-blur p-4 shadow-soft border-2 transition ${active ? "border-primary scale-[1.02]" : "border-transparent"}`}>
      <div className={`flex items-center gap-2 ${side === "right" ? "flex-row-reverse" : ""}`}>
        <img src={mascot} alt="" className="h-10 w-10 rounded-full bg-primary/20 p-1"/>
        <p className="font-bold truncate">{name}</p>
      </div>
      <div className="mt-3 h-3 w-full rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-gradient-to-r from-mint to-primary transition-all duration-500" style={{ width: `${pct}%` }}/>
      </div>
      <div className="mt-1 flex items-center gap-1 text-sm font-semibold"><Heart className="h-3.5 w-3.5 fill-destructive text-destructive"/> {hp}/100</div>
    </div>
  );
}

function ScoreBar({ leftName, leftScore, rightName, rightScore, round, total, unit }: {
  leftName: string; leftScore: number; rightName: string; rightScore: number; round: number; total: number; unit: string;
}) {
  return (
    <div className="rounded-3xl bg-background p-4 shadow-soft flex items-center gap-3">
      <div className="flex-1 text-left">
        <p className="text-xs text-muted-foreground">{leftName}</p>
        <p className="font-bold text-2xl">{leftScore} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
      </div>
      <div className="text-center">
        <p className="text-xs text-muted-foreground">Manche</p>
        <p className="font-bold">{round}/{total}</p>
      </div>
      <div className="flex-1 text-right">
        <p className="text-xs text-muted-foreground">{rightName}</p>
        <p className="font-bold text-2xl">{rightScore} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
      </div>
    </div>
  );
}

function EventLog({ events, userId, otherName, myName }: { events: EventRow[]; userId: string; otherName: string; myName: string }) {
  if (!events.length) return null;
  return (
    <section className="mt-6 rounded-2xl bg-background/80 backdrop-blur p-4 shadow-soft">
      <p className="text-xs font-semibold text-muted-foreground mb-2">Historique</p>
      <ul className="space-y-1 text-sm">
        {events.map((e) => {
          const who = e.user_id === userId ? myName : otherName;
          if (e.type === "word_attempt") {
            const p = e.payload as { score?: number; word?: string };
            return <li key={e.id}><strong>{who}</strong> a dit "{p.word}" → {p.score} pts</li>;
          }
          if (e.type === "spell_cast") {
            const p = e.payload as { spell?: string; damage?: number; backfire?: number; emoji?: string };
            return <li key={e.id}>{p.emoji} <strong>{who}</strong> {p.damage ? `lance ${p.spell} (${p.damage} dégâts)` : `rate ${p.spell} (-${p.backfire} retour)`}</li>;
          }
          return null;
        })}
      </ul>
    </section>
  );
}

function Finish({ room, myName, otherName, won, tie, userId, isHost }: {
  room: Room; myName: string; otherName: string; won: boolean; tie: boolean; userId: string; isHost: boolean;
}) {
  const record = useServerFn(recordSession);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const myScore = isHost ? room.host_score : room.guest_score;
    const detail = `${room.game_type === "pronunciation" ? "Duel" : "Sortilèges"} vs ${otherName} — ${won ? "Victoire" : tie ? "Égalité" : "Défaite"}`;
    record({ data: {
      type: room.game_type === "pronunciation" ? "duel" : "sortilege",
      score: room.game_type === "pronunciation" ? Math.min(100, myScore) : (won ? 90 : tie ? 50 : 30),
      duration_sec: 60,
      detail,
    }}).catch(() => {});
  }, [record, room, won, tie, isHost, otherName, userId]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-warm px-4">
      <div className="rounded-3xl bg-background p-10 shadow-pop text-center max-w-md">
        <Trophy className={`h-16 w-16 mx-auto ${won ? "text-sun" : "text-muted-foreground"}`}/>
        <h2 className="mt-4 text-3xl font-bold">
          {tie ? "Égalité !" : won ? "Victoire !" : "Bien joué quand même !"}
        </h2>
        <p className="mt-2 text-foreground/70">
          {myName} {isHost ? room.host_score : room.guest_score} — {otherName} {isHost ? room.guest_score : room.host_score}
        </p>
        <button onClick={() => (window.location.href = "/enfant")}
          className="mt-6 rounded-xl bg-primary text-primary-foreground px-6 py-3 font-semibold shadow-soft inline-flex items-center gap-2">
          <Home className="h-4 w-4"/> Retour au menu
        </button>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">{children}</div>;
}
function HomeBtn() {
  return <a href="/enfant" className="rounded-xl bg-primary text-primary-foreground px-5 py-2 font-semibold">Accueil</a>;
}
