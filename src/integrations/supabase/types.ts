export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      doctor_notifications: {
        Row: {
          child_id: string
          created_at: string
          doctor_id: string
          id: string
          kind: string
          message: string
          metadata: Json
          scheduled_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          child_id: string
          created_at?: string
          doctor_id: string
          id?: string
          kind: string
          message: string
          metadata?: Json
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          doctor_id?: string
          id?: string
          kind?: string
          message?: string
          metadata?: Json
          scheduled_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_notifications_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_notifications_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_events: {
        Row: {
          created_at: string
          id: string
          payload: Json
          room_id: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payload?: Json
          room_id: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json
          room_id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "match_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      match_rooms: {
        Row: {
          created_at: string
          current_word: string | null
          game_type: Database["public"]["Enums"]["game_type"]
          guest_hp: number
          guest_id: string | null
          guest_score: number
          host_hp: number
          host_id: string
          host_score: number
          id: string
          invite_code: string | null
          round: number
          status: Database["public"]["Enums"]["room_status"]
          total_rounds: number
          turn_user_id: string | null
          updated_at: string
          winner_id: string | null
        }
        Insert: {
          created_at?: string
          current_word?: string | null
          game_type: Database["public"]["Enums"]["game_type"]
          guest_hp?: number
          guest_id?: string | null
          guest_score?: number
          host_hp?: number
          host_id: string
          host_score?: number
          id?: string
          invite_code?: string | null
          round?: number
          status?: Database["public"]["Enums"]["room_status"]
          total_rounds?: number
          turn_user_id?: string | null
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          current_word?: string | null
          game_type?: Database["public"]["Enums"]["game_type"]
          guest_hp?: number
          guest_id?: string | null
          guest_score?: number
          host_hp?: number
          host_id?: string
          host_score?: number
          id?: string
          invite_code?: string | null
          round?: number
          status?: Database["public"]["Enums"]["room_status"]
          total_rounds?: number
          turn_user_id?: string | null
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          child_code: string | null
          created_at: string
          display_name: string | null
          doctor_id: string | null
          id: string
          parent_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          stars: number
          updated_at: string
        }
        Insert: {
          child_code?: string | null
          created_at?: string
          display_name?: string | null
          doctor_id?: string | null
          id: string
          parent_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          stars?: number
          updated_at?: string
        }
        Update: {
          child_code?: string | null
          created_at?: string
          display_name?: string | null
          doctor_id?: string | null
          id?: string
          parent_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          stars?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          detail: string | null
          duration_sec: number
          id: string
          score: number
          type: Database["public"]["Enums"]["session_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          duration_sec?: number
          id?: string
          score?: number
          type: Database["public"]["Enums"]["session_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          duration_sec?: number
          id?: string
          score?: number
          type?: Database["public"]["Enums"]["session_type"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_my_child: { Args: { _child_id: string }; Returns: boolean }
      is_my_patient: { Args: { _child_id: string }; Returns: boolean }
      is_opponent: { Args: { _other: string }; Returns: boolean }
      is_room_participant: { Args: { _room_id: string }; Returns: boolean }
    }
    Enums: {
      game_type: "pronunciation" | "spell_duel"
      room_status: "waiting" | "playing" | "finished" | "abandoned"
      session_type:
        | "prononciation"
        | "respiration"
        | "compagnon"
        | "duel"
        | "sortilege"
      user_role: "parent" | "child" | "doctor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      game_type: ["pronunciation", "spell_duel"],
      room_status: ["waiting", "playing", "finished", "abandoned"],
      session_type: [
        "prononciation",
        "respiration",
        "compagnon",
        "duel",
        "sortilege",
      ],
      user_role: ["parent", "child", "doctor"],
    },
  },
} as const
