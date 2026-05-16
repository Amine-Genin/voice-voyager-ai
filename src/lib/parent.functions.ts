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

    const { data: me } = await supabase
      .from("profiles").select("role").eq("id", userId).single();
    if (me?.role !== "parent") throw new Error("Seul un parent peut rattacher un enfant.");

    const { data: child, error } = await supabase
      .from("profiles").select("id, parent_id, parent2_id, role")
      .eq("child_code", data.code).maybeSingle();
    if (error) throw new Error(error.message);
    if (!child || child.role !== "child") throw new Error("Code invalide.");

    // Already linked to this parent
    if (child.parent_id === userId || (child as any).parent2_id === userId) {
      return { child_id: child.id };
    }

    // Slot 1 free
    if (!child.parent_id) {
      const { error: upErr } = await supabase
        .from("profiles").update({ parent_id: userId }).eq("id", child.id);
      if (upErr) throw new Error(upErr.message);
      return { child_id: child.id };
    }

    // Slot 2 free
    if (!(child as any).parent2_id) {
      const { error: upErr } = await supabase
        .from("profiles").update({ parent2_id: userId } as any).eq("id", child.id);
      if (upErr) throw new Error(upErr.message);
      return { child_id: child.id };
    }

    // Both slots taken by other parents
    throw new Error("Cet enfant est déjà rattaché à 2 parents. Limite atteinte.");
  });

export const listMyChildren = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    // Children where this user is parent1 OR parent2
    const [r1, r2] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, display_name, child_code, stars, doctor_id, doctor:profiles!profiles_doctor_id_fkey(display_name)")
        .eq("parent_id", userId),
      supabase
        .from("profiles")
        .select("id, display_name, child_code, stars, doctor_id, doctor:profiles!profiles_doctor_id_fkey(display_name)")
        .eq("parent2_id", userId),
    ]);

    if (r1.error) throw new Error(r1.error.message);
    if (r2.error) throw new Error(r2.error.message);

    // Merge and deduplicate
    const seen = new Set<string>();
    const all = [...(r1.data ?? []), ...(r2.data ?? [])].filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    return all;
  });

export const linkChildToDoctorByEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ child_id: z.string().uuid(), doctor_email: z.string().email() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: me } = await supabase.from("profiles").select("role").eq("id", userId).single();
    if (me?.role !== "parent") throw new Error("Seul un parent peut rattacher un enfant à un thérapeute.");

    const { data: child, error: childErr } = await supabase
      .from("profiles")
      .select("id, parent_id, parent2_id, role, doctor_id")
      .eq("id", data.child_id)
      .maybeSingle();
    if (childErr) throw new Error(childErr.message);
    if (!child || child.role !== "child") throw new Error("Enfant introuvable.");
    if (child.parent_id !== userId && (child as any).parent2_id !== userId)
      throw new Error("Vous n'êtes pas le parent de cet enfant.");

    // Already has a doctor
    if ((child as any).doctor_id) throw new Error("Cet enfant a déjà un thérapeute rattaché.");

    const { data: doctor, error: docErr } = await supabase
      .from("profiles")
      .select("id, role, display_name")
      .eq("role", "doctor")
      .ilike("display_name", data.doctor_email.split("@")[0])
      .maybeSingle();
    if (docErr) throw new Error(docErr.message);
    if (!doctor) throw new Error("Thérapeute introuvable.");

    const { error: upErr } = await supabase.from("profiles").update({ doctor_id: doctor.id }).eq("id", child.id);
    if (upErr) throw new Error(upErr.message);

    return { ok: true, doctor_id: doctor.id, doctor_name: doctor.display_name };
  });
