import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export type Profile = {
  id: string;
  role: "parent" | "child" | "doctor";
  display_name: string | null;
  child_code: string | null;
  parent_id: string | null;
  doctor_id?: string | null;
  stars: number;
};

export function useProfile() {
  const { user, loading } = useAuth();
  const q = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, role, display_name, child_code, parent_id, doctor_id, stars")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data as Profile;
    },
  });
  return { ...q, authLoading: loading };
}
