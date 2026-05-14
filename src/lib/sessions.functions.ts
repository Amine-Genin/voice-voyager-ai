import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SessionInput = z.object({
  type: z.enum(["prononciation", "respiration", "compagnon", "duel", "sortilege"]),
  score: z.number().min(0).max(100),
  duration_sec: z.number().min(0).max(3600),
  detail: z.string().max(500).optional(),
});

export const recordSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SessionInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("sessions").insert({
      user_id: userId,
      type: data.type,
      score: data.score,
      duration_sec: data.duration_sec,
      detail: data.detail ?? null,
    });
    if (error) throw new Error(error.message);

    // Bump stars on profile
    const stars = Math.max(1, Math.round(data.score / 20));
    const { data: profile } = await supabase
      .from("profiles").select("stars").eq("id", userId).single();
    await supabase.from("profiles").update({
      stars: (profile?.stars ?? 0) + stars,
    }).eq("id", userId);

    return { ok: true, starsEarned: stars };
  });

export const listMySessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("sessions").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listChildSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ child_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: rows, error } = await supabase
      .from("sessions").select("*").eq("user_id", data.child_id)
      .order("created_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });
