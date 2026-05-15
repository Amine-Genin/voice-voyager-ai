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
      // include doctor_id and join doctor display_name via self-reference
      .select("id, display_name, child_code, stars, doctor_id, doctor:profiles!profiles_doctor_id_fkey(display_name)")
      .eq("parent_id", userId);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const linkChildToDoctorByEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ child_id: z.string().uuid(), doctor_email: z.string().email() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Verify caller is a parent
    const { data: me } = await supabase.from("profiles").select("role").eq("id", userId).single();
    if (me?.role !== "parent") throw new Error("Seul un parent peut rattacher un enfant à un thérapeute.");

    // Verify the child belongs to this parent
    const { data: child, error: childErr } = await supabase
      .from("profiles")
      .select("id, parent_id, role")
      .eq("id", data.child_id)
      .maybeSingle();
    if (childErr) throw new Error(childErr.message);
    if (!child || child.role !== "child") throw new Error("Enfant introuvable.");
    if (child.parent_id !== userId) throw new Error("Vous n'êtes pas le parent de cet enfant.");

    // Find the doctor by email
    const { data: doctor, error: docErr } = await supabase
      .from("profiles")
      .select("id, role, display_name, email")
      .eq("email", data.doctor_email)
      .maybeSingle();
    if (docErr) throw new Error(docErr.message);
    if (!doctor || doctor.role !== "doctor") throw new Error("Thérapeute introuvable.");

    // Attach child to doctor
    const { error: upErr } = await supabase.from("profiles").update({ doctor_id: doctor.id }).eq("id", child.id);
    if (upErr) throw new Error(upErr.message);

    return { ok: true, doctor_id: doctor.id, doctor_name: doctor.display_name };
  });
