import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const linkChildByCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ code: z.string().regex(/^\d{6}$/) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Verify caller is a parent
    const { data: me } = await supabase
      .from("profiles").select("role").eq("id", userId).single();
    if (me?.role !== "parent") throw new Error("Seul un parent peut rattacher un enfant.");

    const { data: child, error } = await supabase
      .from("profiles").select("id, parent_id, role")
      .eq("child_code", data.code).maybeSingle();
    if (error) throw new Error(error.message);
    if (!child || child.role !== "child") throw new Error("Code invalide.");
    if (child.parent_id && child.parent_id !== userId)
      throw new Error("Cet enfant est déjà rattaché à un autre parent.");

    const { error: upErr } = await supabase
      .from("profiles").update({ parent_id: userId }).eq("id", child.id);
    if (upErr) throw new Error(upErr.message);
    return { child_id: child.id };
  });

export const listMyChildren = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, child_code, stars")
      .eq("parent_id", userId);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
