import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarClock,
  Download,
  FileText,
  KeyRound,
  LogOut,
  Stethoscope,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import {
  linkPatientByCode,
  listDoctorNotifications,
  listMyPatientsWithProgress,
  listPatientSessionsForDoctor,
  resolveDoctorNotification,
} from "@/lib/doctor.functions";
import { generateSessionReport } from "@/lib/report";
import { supabase } from "@/integrations/supabase/client";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/doctor")({
  head: () => ({ meta: [{ title: "Parlami — Dashboard thérapeute" }] }),
  component: DoctorDashboard,
});

type DoctorSession = {
  id: string;
  type: string;
  score: number;
  duration_sec: number;
  detail: string | null;
  created_at: string;
};

function DoctorDashboard() {
  const nav = useNavigate();
  const { user, loading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useProfile();

  const fetchPatients = useServerFn(listMyPatientsWithProgress);
  const fetchNotifications = useServerFn(listDoctorNotifications);
  const fetchSessions = useServerFn(listPatientSessionsForDoctor);
  const linkPatient = useServerFn(linkPatientByCode);
  const resolveNotification = useServerFn(resolveDoctorNotification);

  const [code, setCode] = useState("");
  const [linkErr, setLinkErr] = useState<string | null>(null);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) nav({ to: "/doctor-auth" });
  }, [loading, user, nav]);

  useEffect(() => {
    // Only redirect if profile is fully loaded and role is confirmed not doctor
    if (!loading && !profileLoading && user && profile && profile.role !== "doctor") {
      nav({ to: "/doctor-auth" });
    }
  }, [loading, profileLoading, user, profile, nav]);

  const patientsQ = useQuery({
    queryKey: ["doctor-patients", user?.id],
    enabled: !!user && profile?.role === "doctor",
    queryFn: () => fetchPatients(),
  });

  const notificationsQ = useQuery({
    queryKey: ["doctor-notifications", user?.id],
    enabled: !!user && profile?.role === "doctor",
    queryFn: () => fetchNotifications(),
  });

  useEffect(() => {
    if (!activeChildId && patientsQ.data?.length) {
      setActiveChildId(patientsQ.data[0].id);
    }
  }, [activeChildId, patientsQ.data]);

  const sessionsQ = useQuery({
    queryKey: ["doctor-child-sessions", activeChildId],
    enabled: !!activeChildId,
    queryFn: () => fetchSessions({ data: { child_id: activeChildId! } }),
  });

  const activeChild = useMemo(
    () => patientsQ.data?.find((c) => c.id === activeChildId),
    [patientsQ.data, activeChildId],
  );

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkErr(null);
    try {
      await linkPatient({ data: { code } });
      setCode("");
      await Promise.all([patientsQ.refetch(), notificationsQ.refetch()]);
    } catch (err) {
      setLinkErr(err instanceof Error ? err.message : "Erreur");
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/" });
  };

  const resolveAlert = async (id: string) => {
    setResolvingId(id);
    try {
      await resolveNotification({ data: { id } });
      await notificationsQ.refetch();
    } finally {
      setResolvingId(null);
    }
  };

  if (loading || profileLoading || !user || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <img src={mascot} alt="" className="h-16 w-16 animate-float" />
      </div>
    );
  }

  const openAlerts = (notificationsQ.data ?? []).filter((n: any) => n.status === "open");

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="bg-background border-b border-border">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between">
          <Link to="/doctor" className="flex items-center gap-2">
            <img src={mascot} alt="" className="h-9 w-9" />
            <span className="font-display font-bold">Parlami · Thérapeute</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{profile.display_name ?? user.email}</span>
            <button onClick={logout} className="rounded-xl p-2 hover:bg-muted" title="Déconnexion">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 space-y-8">
        <section className="rounded-3xl bg-background p-6 shadow-soft">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <KeyRound className="h-5 w-5" /> Rattacher un enfant à votre suivi
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Saisissez le code enfant à 6 chiffres pour commencer le suivi thérapeutique.
          </p>
          <form onSubmit={submitCode} className="mt-4 flex gap-2 max-w-sm">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              inputMode="numeric"
              className="flex-1 rounded-xl border border-border px-4 py-3 font-mono text-center tracking-widest outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              disabled={code.length !== 6}
              className="rounded-xl bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-50"
            >
              Lier
            </button>
          </form>
          {linkErr && <p className="mt-2 text-sm text-destructive">{linkErr}</p>}
        </section>

        <section className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Stethoscope className="h-5 w-5" /> Mes patients
              </h3>
              <span className="text-xs rounded-full bg-muted px-2.5 py-1">
                {(patientsQ.data ?? []).length} patient(s)
              </span>
            </div>

            {(patientsQ.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground mt-4">Aucun enfant rattaché pour le moment.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {(patientsQ.data ?? []).map((child) => (
                  <button
                    key={child.id}
                    onClick={() => setActiveChildId(child.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      activeChildId === child.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold">{child.display_name ?? "Enfant"}</p>
                      <span className="text-xs text-muted-foreground">{child.stars} ⭐</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>Sessions: {child.totalSessions}</span>
                      <span>
                        Delta 30j: {child.progressDelta > 0 ? "+" : ""}
                        {child.progressDelta}
                      </span>
                      <span>
                        Dernière séance: {child.lastSessionAt ? new Date(child.lastSessionAt).toLocaleDateString("fr-FR") : "—"}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      {child.progressDelta > 0 ? (
                        <span className="inline-flex items-center gap-1 text-green-700">
                          <TrendingUp className="h-4 w-4" /> Progression
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <TrendingDown className="h-4 w-4" /> Stagnation possible
                        </span>
                      )}
                      {child.needsAttention && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 text-xs">
                          <CalendarClock className="h-3.5 w-3.5" /> Contrôle clinique recommandé
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-background p-6 shadow-soft">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Bell className="h-5 w-5" /> Notifications automatiques
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Si un enfant ne progresse pas sur 2 mois, une alerte de rendez-vous clinique est créée automatiquement.
            </p>
            <div className="mt-4 space-y-3 max-h-96 overflow-auto pr-1">
              {openAlerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune alerte ouverte.</p>
              ) : (
                openAlerts.map((n: any) => (
                  <div key={n.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-sm font-medium text-amber-900">{n.message}</p>
                    <p className="text-xs text-amber-700 mt-1">
                      Date de convocation suggérée: {n.scheduled_date ? new Date(n.scheduled_date).toLocaleDateString("fr-FR") : "à définir"}
                    </p>
                    <button
                      onClick={() => resolveAlert(n.id)}
                      disabled={resolvingId === n.id}
                      className="mt-2 text-xs rounded-lg bg-amber-600 text-white px-3 py-1.5 disabled:opacity-60"
                    >
                      {resolvingId === n.id ? "..." : "Marquer comme traitée"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-background p-6 shadow-soft">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" /> Rapports de séances
          </h3>
          {!activeChild ? (
            <p className="text-sm text-muted-foreground mt-3">Sélectionnez un patient pour afficher ses séances.</p>
          ) : (sessionsQ.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground mt-3">Aucune séance enregistrée pour ce patient.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {(sessionsQ.data as DoctorSession[]).slice(0, 50).map((s) => (
                <li key={s.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {s.type} · {s.score}/100
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(s.created_at).toLocaleString("fr-FR")} · {Math.round(s.duration_sec / 60)} min
                    </p>
                    {s.detail && <p className="text-sm text-muted-foreground mt-1">{s.detail}</p>}
                  </div>
                  <button
                    onClick={() =>
                      generateSessionReport({
                        childName: activeChild?.display_name ?? "Enfant",
                        doctorName: profile.display_name ?? "Docteur",
                        session: s,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-3 py-2 text-sm font-semibold shadow-soft hover:opacity-90"
                  >
                    <Download className="h-4 w-4" /> PDF
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
