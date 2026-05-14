import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DUEL_WORDS, SPELLS, pickWord } from "./words";

const GameType = z.enum(["pronunciation", "spell_duel"]);

function genCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

/** Create a private room and return invite code. */
export const createMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game_type: GameType }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const code = genCode();
    const { data: room, error } = await supabase
      .from("match_rooms")
      .insert({
        game_type: data.game_type,
        host_id: userId,
        invite_code: code,
        turn_user_id: userId,
        status: "waiting",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return room;
  });

/** Join a room by invite code. */
export const joinByCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ code: z.string().min(4).max(12) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: room, error } = await supabase
      .from("match_rooms")
      .select("*")
      .eq("invite_code", data.code.toUpperCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!room) throw new Error("Code introuvable.");
    if (room.status !== "waiting") throw new Error("Cette partie n'est plus disponible.");
    if (room.host_id === userId) return room;

    const word = pickWord(DUEL_WORDS);
    const { data: updated, error: upErr } = await supabase
      .from("match_rooms")
      .update({
        guest_id: userId,
        status: "playing",
        current_word: word,
        round: 1,
      })
      .eq("id", room.id)
      .eq("status", "waiting")
      .select()
      .single();
    if (upErr || !updated) throw new Error("Salle déjà prise.");
    return updated;
  });

/** Try to join any waiting room of given type, otherwise create one. */
export const findOrCreateMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ game_type: GameType }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Try to claim oldest waiting room not hosted by me
    const { data: candidates } = await supabase
      .from("match_rooms")
      .select("*")
      .eq("status", "waiting")
      .eq("game_type", data.game_type)
      .neq("host_id", userId)
      .order("created_at", { ascending: true })
      .limit(5);
    for (const c of candidates ?? []) {
      const word = pickWord(DUEL_WORDS);
      const { data: claimed } = await supabase
        .from("match_rooms")
        .update({
          guest_id: userId,
          status: "playing",
          current_word: word,
          round: 1,
        })
        .eq("id", c.id)
        .eq("status", "waiting")
        .select()
        .maybeSingle();
      if (claimed) return claimed;
    }
    // None claimed → create
    const code = genCode();
    const { data: room, error } = await supabase
      .from("match_rooms")
      .insert({
        game_type: data.game_type,
        host_id: userId,
        invite_code: code,
        turn_user_id: userId,
        status: "waiting",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return room;
  });

/** Submit a word attempt in pronunciation duel. */
export const submitWord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      room_id: z.string().uuid(),
      score: z.number().min(0).max(100),
      transcript: z.string().max(200),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: room, error } = await supabase
      .from("match_rooms").select("*").eq("id", data.room_id).single();
    if (error || !room) throw new Error("Salle introuvable.");
    if (room.status !== "playing") throw new Error("Partie non active.");

    const isHost = room.host_id === userId;
    const isGuest = room.guest_id === userId;
    if (!isHost && !isGuest) throw new Error("Tu n'es pas dans cette partie.");

    const update: {
      host_score?: number; guest_score?: number; round?: number;
      current_word?: string; status?: "playing" | "finished"; winner_id?: string | null;
    } = {};
    if (isHost) update.host_score = (room.host_score ?? 0) + data.score;
    else update.guest_score = (room.guest_score ?? 0) + data.score;

    // Log event
    await supabase.from("match_events").insert({
      room_id: room.id, user_id: userId,
      type: "word_attempt",
      payload: { score: data.score, transcript: data.transcript, word: room.current_word },
    });

    // Advance round if both have submitted (track via events)
    const { data: events } = await supabase
      .from("match_events").select("user_id, type, payload, created_at")
      .eq("room_id", room.id).eq("type", "word_attempt")
      .gte("created_at", new Date(Date.now() - 60_000).toISOString());

    const thisRoundEvents = (events ?? []).filter((e) =>
      (e.payload as { word?: string })?.word === room.current_word,
    );
    const hostDone = thisRoundEvents.some((e) => e.user_id === room.host_id);
    const guestDone = thisRoundEvents.some((e) => e.user_id === room.guest_id);

    if (hostDone && guestDone) {
      const nextRound = (room.round ?? 1) + 1;
      if (nextRound > (room.total_rounds ?? 5)) {
        // Finished
        const finalHost = (isHost ? update.host_score : room.host_score) as number;
        const finalGuest = (isGuest ? update.guest_score : room.guest_score) as number;
        update.status = "finished";
        update.winner_id =
          finalHost === finalGuest ? null : (finalHost > finalGuest ? room.host_id : room.guest_id);
      } else {
        update.round = nextRound;
        update.current_word = pickWord(DUEL_WORDS);
      }
    }

    await supabase.from("match_rooms").update(update).eq("id", room.id);
    return { ok: true };
  });

/** Cast a spell in spell_duel. */
export const castSpell = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      room_id: z.string().uuid(),
      spell: z.string().max(40),
      success: z.boolean(),
      similarity: z.number().min(0).max(1),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: room, error } = await supabase
      .from("match_rooms").select("*").eq("id", data.room_id).single();
    if (error || !room) throw new Error("Salle introuvable.");
    if (room.status !== "playing") throw new Error("Partie non active.");
    if (room.turn_user_id !== userId) throw new Error("Ce n'est pas ton tour.");

    const spell = SPELLS.find((s) => s.name.toLowerCase() === data.spell.toLowerCase());
    if (!spell) throw new Error("Sortilège inconnu.");

    const isHost = room.host_id === userId;
    let hostHp = room.host_hp ?? 100;
    let guestHp = room.guest_hp ?? 100;
    let damage = 0;
    let backfire = 0;

    if (data.success) {
      damage = Math.round(spell.damage * (0.6 + 0.4 * data.similarity));
      if (isHost) guestHp = Math.max(0, guestHp - damage);
      else hostHp = Math.max(0, hostHp - damage);
    } else {
      backfire = 5;
      if (isHost) hostHp = Math.max(0, hostHp - backfire);
      else guestHp = Math.max(0, guestHp - backfire);
    }

    const otherId = isHost ? room.guest_id : room.host_id;
    const update: {
      host_hp: number; guest_hp: number; turn_user_id: string | null; round: number;
      status?: "finished"; winner_id?: string | null;
    } = {
      host_hp: hostHp,
      guest_hp: guestHp,
      turn_user_id: otherId,
      round: (room.round ?? 1) + 1,
    };
    if (hostHp <= 0 || guestHp <= 0) {
      update.status = "finished";
      update.winner_id = hostHp <= 0 ? room.guest_id : room.host_id;
    }

    await supabase.from("match_events").insert({
      room_id: room.id, user_id: userId,
      type: "spell_cast",
      payload: { spell: spell.name, damage, backfire, success: data.success, emoji: spell.emoji },
    });
    await supabase.from("match_rooms").update(update).eq("id", room.id);
    return { ok: true, damage, backfire };
  });

export const leaveMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ room_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: room } = await supabase
      .from("match_rooms").select("*").eq("id", data.room_id).single();
    if (!room) return { ok: true };
    if (room.status === "finished") return { ok: true };
    const otherId = room.host_id === userId ? room.guest_id : room.host_id;
    await supabase.from("match_rooms").update({
      status: "abandoned",
      winner_id: otherId,
    }).eq("id", room.id);
    return { ok: true };
  });
