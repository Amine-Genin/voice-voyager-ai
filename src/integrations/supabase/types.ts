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
          parent2_id: string | null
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
          parent2_id?: string | null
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
          parent2_id?: string | null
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
      achievements: {
        Row: {
          code: string
          created_at: string
          criteria: Json
          description: string
          icon: string | null
          id: string
          is_active: boolean
          star_reward: number
          title: string
          type: string
        }
        Insert: {
          code: string
          created_at?: string
          criteria?: Json
          description: string
          icon?: string | null
          id?: string
          is_active?: boolean
          star_reward?: number
          title: string
          type: string
        }
        Update: {
          code?: string
          created_at?: string
          criteria?: Json
          description?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          star_reward?: number
          title?: string
          type?: string
        }
        Relationships: []
      }
      daily_challenge_progress: {
        Row: {
          challenge_id: string
          completed_at: string | null
          completions: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          challenge_id: string
          completed_at?: string | null
          completions?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          completions?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_challenges: {
        Row: {
          challenge_date: string
          created_at: string
          description: string
          exercise_id: string
          id: string
          is_active: boolean
          star_reward: number
          target_completions: number
          title: string
        }
        Insert: {
          challenge_date?: string
          created_at?: string
          description: string
          exercise_id: string
          id?: string
          is_active?: boolean
          star_reward?: number
          target_completions?: number
          title: string
        }
        Update: {
          challenge_date?: string
          created_at?: string
          description?: string
          exercise_id?: string
          id?: string
          is_active?: boolean
          star_reward?: number
          target_completions?: number
          title?: string
        }
        Relationships: []
      }
      exercise_progress: {
        Row: {
          attempts: number
          average_score: number
          best_score: number
          completions: number
          created_at: string
          exercise_id: string
          id: string
          last_attempted: string | null
          mastery: number
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          average_score?: number
          best_score?: number
          completions?: number
          created_at?: string
          exercise_id: string
          id?: string
          last_attempted?: string | null
          mastery?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          average_score?: number
          best_score?: number
          completions?: number
          created_at?: string
          exercise_id?: string
          id?: string
          last_attempted?: string | null
          mastery?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string
          content: Json
          created_at: string
          description: string
          difficulty: string
          duration_seconds: number
          id: string
          instructions: string
          is_active: boolean
          target_issues: string[]
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          content?: Json
          created_at?: string
          description: string
          difficulty: string
          duration_seconds?: number
          id?: string
          instructions: string
          is_active?: boolean
          target_issues: string[]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: Json
          created_at?: string
          description?: string
          difficulty?: string
          duration_seconds?: number
          id?: string
          instructions?: string
          is_active?: boolean
          target_issues?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      parent_child_analytics: {
        Row: {
          average_clarity: number
          child_id: string
          created_at: string
          exercises_completed: number
          id: string
          improvement_areas: string[]
          parent_id: string
          primary_issue: string | null
          speech_quality_trend: number
          total_sessions: number
          updated_at: string
          week_of: string | null
        }
        Insert: {
          average_clarity?: number
          child_id: string
          created_at?: string
          exercises_completed?: number
          id?: string
          improvement_areas?: string[]
          parent_id: string
          primary_issue?: string | null
          speech_quality_trend?: number
          total_sessions?: number
          updated_at?: string
          week_of?: string | null
        }
        Update: {
          average_clarity?: number
          child_id?: string
          created_at?: string
          exercises_completed?: number
          id?: string
          improvement_areas?: string[]
          parent_id?: string
          primary_issue?: string | null
          speech_quality_trend?: number
          total_sessions?: number
          updated_at?: string
          week_of?: string | null
        }
        Relationships: []
      }
      recommended_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          expires_at: string | null
          id: string
          priority: number
          recommended_at: string
          target_issue: string
          user_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          expires_at?: string | null
          id?: string
          priority?: number
          recommended_at?: string
          target_issue: string
          user_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          expires_at?: string | null
          id?: string
          priority?: number
          recommended_at?: string
          target_issue?: string
          user_id?: string
        }
        Relationships: []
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
      speech_analysis_metrics: {
        Row: {
          articulation_score: number
          clarity_score: number
          created_at: string
          detected_issues: string[] | null
          exercise_id: string | null
          fluency_score: number
          id: string
          metadata: Json
          similarity_score: number
          speech_duration: number
          speech_rate: number
          spoken_text: string
          target_text: string
          user_id: string
        }
        Insert: {
          articulation_score: number
          clarity_score: number
          created_at?: string
          detected_issues?: string[] | null
          exercise_id?: string | null
          fluency_score: number
          id?: string
          metadata?: Json
          similarity_score: number
          speech_duration: number
          speech_rate: number
          spoken_text: string
          target_text: string
          user_id: string
        }
        Update: {
          articulation_score?: number
          clarity_score?: number
          created_at?: string
          detected_issues?: string[] | null
          exercise_id?: string | null
          fluency_score?: number
          id?: string
          metadata?: Json
          similarity_score?: number
          speech_duration?: number
          speech_rate?: number
          spoken_text?: string
          target_text?: string
          user_id?: string
        }
        Relationships: []
      }
      speech_diagnostics: {
        Row: {
          articulation_score: number | null
          average_clarity: number
          average_duration: number
          completed: boolean
          created_at: string
          detected_issues: string[]
          diagnostic_date: string
          id: string
          lambdacism_score: number | null
          overall_speech_quality: number
          rhotacism_score: number | null
          sigmatism_score: number | null
          stuttering_score: number | null
          test_results: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          articulation_score?: number | null
          average_clarity?: number
          average_duration?: number
          completed?: boolean
          created_at?: string
          detected_issues?: string[]
          diagnostic_date?: string
          id?: string
          lambdacism_score?: number | null
          overall_speech_quality?: number
          rhotacism_score?: number | null
          sigmatism_score?: number | null
          stuttering_score?: number | null
          test_results?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          articulation_score?: number | null
          average_clarity?: number
          average_duration?: number
          completed?: boolean
          created_at?: string
          detected_issues?: string[]
          diagnostic_date?: string
          id?: string
          lambdacism_score?: number | null
          overall_speech_quality?: number
          rhotacism_score?: number | null
          sigmatism_score?: number | null
          stuttering_score?: number | null
          test_results?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      streaks: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_activity_date: string
          longest_streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          created_at: string
          id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          created_at?: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          id?: string
          unlocked_at?: string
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
