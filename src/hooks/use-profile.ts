import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export type Profile = {
  id: string;
  role: "parent" | "child" | "doctor";
  display_name: string | null;
  child_code: string | null;
  parent_id: string | null;
  parent2_id?: string | null;
  doctor_id?: string | null;
  stars: number;
};

const PROFILE_SELECT = "id, role, display_name, child_code, parent_id, parent2_id, doctor_id, stars";

export function useProfile() {
  const { user, loading } = useAuth();
  const q = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user && !loading,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_SELECT)
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;

      // Profile missing — create it respecting the role from auth metadata
      if (!data) {
        const meta = user!.user_metadata ?? {};
        const role = meta.role === "doctor" ? "doctor" : meta.role === "parent" ? "parent" : "child";
        const display_name = meta.display_name ?? meta.full_name ?? user!.email?.split("@")[0] ?? "Utilisateur";
        const child_code = role === "child" ? String(Math.floor(100000 + Math.random() * 900000)) : null;
        const { data: created, error: insertErr } = await supabase
          .from("profiles")
          .insert({ id: user!.id, role, display_name, ...(child_code ? { child_code } : {}) })
          .select(PROFILE_SELECT)
          .single();
        if (insertErr) throw insertErr;
        return created as Profile;
      }

      // Profile exists but child has no child_code — generate one
      if (data.role === "child" && !data.child_code) {
        const child_code = String(Math.floor(100000 + Math.random() * 900000));
        const { data: updated, error: updateErr } = await supabase
          .from("profiles")
          .update({ child_code })
          .eq("id", user!.id)
          .select(PROFILE_SELECT)
          .single();
        if (updateErr) throw updateErr;
        return updated as Profile;
      }

      return data as Profile;
    },
  });
  // isLoading is false when query is disabled (no user yet)
  // treat as loading if auth is still loading OR query is actively fetching
  const isLoading = loading || (!!user && q.isLoading);
  return { ...q, isLoading, authLoading: loading };
}
