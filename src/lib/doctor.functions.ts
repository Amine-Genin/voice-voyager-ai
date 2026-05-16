import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type SessionRow = {
  id: string;
  user_id: string;
  score: number;
  type: string;
  duration_sec: number;
  detail: string | null;
  created_at: string;
};

function avgScore(rows: SessionRow[]) {
  if (!rows.length) return 0;
  return Math.round(rows.reduce((acc, row) => acc + row.score, 0) / rows.length);
}

function daysSince(isoDate: string | null) {
  if (!isoDate) return 9999;
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function splitProgressWindows(rows: SessionRow[]) {
  const now = Date.now();
  const d30 = 30 * 24 * 60 * 60 * 1000;
  const recent30 = rows.filter((r) => now - new Date(r.created_at).getTime() <= d30);
  const previous30 = rows.filter((r) => {
    const age = now - new Date(r.created_at).getTime();
    return age > d30 && age <= d30 * 2;
  });
  return { recent30, previous30 };
}

export const linkPatientByCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().regex(/^\d{6}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: me } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (me?.role !== "doctor") {
      throw new Error("Seul un médecin peut rattacher un enfant.");
    }

    const { data: child, error } = await supabase
      .from("profiles")
      .select("id, role, doctor_id, display_name")
      .eq("child_code", data.code)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!child || child.role !== "child") throw new Error("Code enfant invalide.");
    if (child.doctor_id && child.doctor_id !== userId) {
      throw new Error("Cet enfant est déjà suivi par un autre thérapeute. Un enfant ne peut avoir qu'un seul thérapeute.");
    }

    const { error: upErr } = await supabase
      .from("profiles")
      .update({ doctor_id: userId })
      .eq("id", child.id);

    if (upErr) throw new Error(upErr.message);

    return { child_id: child.id, child_name: child.display_name };
  });

export const listMyPatientsWithProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const { data: me, error: meErr } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (meErr) throw new Error(meErr.message);
    if (me?.role !== "doctor") {
      throw new Error("Accès réservé au médecin.");
    }

    const { data: patients, error: patientsErr } = await supabase
      .from("profiles")
      .select("id, display_name, stars, child_code, parent_id")
      .eq("doctor_id", userId)
      .eq("role", "child")
      .order("updated_at", { ascending: false });

    if (patientsErr) throw new Error(patientsErr.message);

    const childIds = (patients ?? []).map((p) => p.id);
    if (!childIds.length) return [];

    const { data: sessions, error: sessionsErr } = await supabase
      .from("sessions")
      .select("id, user_id, score, type, duration_sec, detail, created_at")
      .in("user_id", childIds)
      .order("created_at", { ascending: false });

    if (sessionsErr) throw new Error(sessionsErr.message);

    const byChild = new Map<string, SessionRow[]>();
    for (const row of (sessions ?? []) as SessionRow[]) {
      const list = byChild.get(row.user_id) ?? [];
      list.push(row);
      byChild.set(row.user_id, list);
    }

    const out = [] as Array<{
      id: string;
      display_name: string | null;
      stars: number;
      child_code: string | null;
      parent_id: string | null;
      totalSessions: number;
      lastSessionAt: string | null;
      avgRecent30: number;
      avgPrevious30: number;
      progressDelta: number;
      stagnationDays: number;
      needsAttention: boolean;
    }>;

    for (const patient of patients ?? []) {
      const rows = byChild.get(patient.id) ?? [];
      const { recent30, previous30 } = splitProgressWindows(rows);
      const avgRecent30 = avgScore(recent30);
      const avgPrevious30 = avgScore(previous30);
      const progressDelta = avgRecent30 - avgPrevious30;
      const lastSessionAt = rows[0]?.created_at ?? null;
      const stagnationDays = daysSince(lastSessionAt);

      // Trigger an automatic alert if there is no improvement over roughly 2 months.
      const noActivityFor2Months = stagnationDays >= 60;
      const noProgressOver2Months = rows.length >= 3 && progressDelta <= 0 && (recent30.length + previous30.length) >= 3;
      const needsAttention = noActivityFor2Months || noProgressOver2Months;

      if (needsAttention) {
        const { data: openAlert, error: alertErr } = await supabase
          .from("doctor_notifications")
          .select("id")
          .eq("doctor_id", userId)
          .eq("child_id", patient.id)
          .eq("kind", "stagnation_alert")
          .eq("status", "open")
          .maybeSingle();

        if (alertErr) throw new Error(alertErr.message);

        if (!openAlert) {
          const childName = patient.display_name ?? "Enfant";
          const scheduledDate = new Date();
          scheduledDate.setDate(scheduledDate.getDate() + 7);

          const { error: insertErr } = await supabase
            .from("doctor_notifications")
            .insert({
              doctor_id: userId,
              child_id: patient.id,
              kind: "stagnation_alert",
              status: "open",
              scheduled_date: scheduledDate.toISOString().slice(0, 10),
              message: `${childName}: pas de progression notable sur 2 mois. Planifier un rendez-vous clinique.`,
              metadata: {
                stagnationDays,
                avgRecent30,
                avgPrevious30,
                progressDelta,
              },
            });

          if (insertErr) throw new Error(insertErr.message);
        }
      }

      out.push({
        id: patient.id,
        display_name: patient.display_name,
        stars: patient.stars ?? 0,
        child_code: patient.child_code,
        parent_id: patient.parent_id,
        totalSessions: rows.length,
        lastSessionAt,
        avgRecent30,
        avgPrevious30,
        progressDelta,
        stagnationDays,
        needsAttention,
      });
    }

    return out;
  });

export const listDoctorNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const { data, error } = await supabase
      .from("doctor_notifications")
      .select("*")
      .eq("doctor_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const resolveDoctorNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { error } = await supabase
      .from("doctor_notifications")
      .update({ status: "resolved" })
      .eq("id", data.id)
      .eq("doctor_id", userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listPatientSessionsForDoctor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ child_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: child, error: childErr } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.child_id)
      .eq("doctor_id", userId)
      .maybeSingle();

    if (childErr) throw new Error(childErr.message);
    if (!child) throw new Error("Cet enfant n'est pas rattaché à votre compte médecin.");

    const { data: sessions, error } = await supabase
      .from("sessions")
      .select("*")
      .eq("user_id", data.child_id)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) throw new Error(error.message);
    return sessions ?? [];
  });
