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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_theme: {
        Row: {
          admin_preview_theme: string | null
          global_theme: string
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_preview_theme?: string | null
          global_theme?: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          admin_preview_theme?: string | null
          global_theme?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      completed_goal_history: {
        Row: {
          average_day_of_week: number | null
          average_pushups: number
          best_day_count: number
          best_day_date: string | null
          best_streak: number
          challenge_year: number
          completed_at: string
          created_at: string
          days_logged: number
          goal: number
          id: string
          period_end: string
          period_start: string
          total_at_completion: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          average_day_of_week?: number | null
          average_pushups?: number
          best_day_count?: number
          best_day_date?: string | null
          best_streak?: number
          challenge_year: number
          completed_at: string
          created_at?: string
          days_logged?: number
          goal: number
          id?: string
          period_end: string
          period_start: string
          total_at_completion: number
          user_id: string
        }
        Update: {
          average_day_of_week?: number | null
          average_pushups?: number
          best_day_count?: number
          best_day_date?: string | null
          best_streak?: number
          challenge_year?: number
          completed_at?: string
          created_at?: string
          days_logged?: number
          goal?: number
          id?: string
          period_end?: string
          period_start?: string
          total_at_completion?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "completed_goal_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completed_goal_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_progress"
            referencedColumns: ["user_id"]
          },
        ]
      }
      counter_activities: {
        Row: {
          created_at: string
          date: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      demo_network_claims: {
        Row: {
          claimed_at: string
          network_hash: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          network_hash: string
        }
        Update: {
          claimed_at?: string
          network_hash?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          key: string
          live_from: string | null
          manual_state: string
          teaser_from: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          live_from?: string | null
          manual_state?: string
          teaser_from?: string | null
          updated_at?: string
        }
        Update: {
          key?: string
          live_from?: string | null
          manual_state?: string
          teaser_from?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      kettlebell_entries: {
        Row: {
          created_at: string
          date: string
          id: string
          minutes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kettlebell_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kettlebell_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_progress"
            referencedColumns: ["user_id"]
          },
        ]
      }
      page_layout_settings: {
        Row: {
          admin_preview: boolean
          global_layout: string
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_preview?: boolean
          global_layout?: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          admin_preview?: boolean
          global_layout?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          card_theme: string
          celebrated_goal: number
          created_at: string
          display_name: string | null
          goal_set_year: number | null
          id: string
          is_test: boolean
          kb_level: string
          kb_style: string
          kb_workouts_per_week: number
          onboarded: boolean
          theme_preference: string | null
          updated_at: string
          yearly_goal: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          card_theme?: string
          celebrated_goal?: number
          created_at?: string
          display_name?: string | null
          goal_set_year?: number | null
          id: string
          is_test?: boolean
          kb_level?: string
          kb_style?: string
          kb_workouts_per_week?: number
          onboarded?: boolean
          theme_preference?: string | null
          updated_at?: string
          yearly_goal?: number
        }
        Update: {
          avatar_url?: string | null
          card_theme?: string
          celebrated_goal?: number
          created_at?: string
          display_name?: string | null
          goal_set_year?: number | null
          id?: string
          is_test?: boolean
          kb_level?: string
          kb_style?: string
          kb_workouts_per_week?: number
          onboarded?: boolean
          theme_preference?: string | null
          updated_at?: string
          yearly_goal?: number
        }
        Relationships: []
      }
      push_up_entries: {
        Row: {
          count: number
          created_at: string
          date: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          date: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          date?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whats_new_seen: {
        Row: {
          announcement_id: string
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          seen_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whats_new_seen_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whats_new_seen_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_progress"
            referencedColumns: ["user_id"]
          },
        ]
      }
      year_end_results: {
        Row: {
          average_pushups: number
          best_day_count: number
          best_day_date: string | null
          best_streak: number
          challenge_year: number
          created_at: string
          days_logged: number
          final_total: number
          goal: number | null
          goal_reached: boolean | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          average_pushups?: number
          best_day_count?: number
          best_day_date?: string | null
          best_streak?: number
          challenge_year: number
          created_at?: string
          days_logged?: number
          final_total?: number
          goal?: number | null
          goal_reached?: boolean | null
          id?: string
          user_id: string
        }
        Update: {
          average_pushups?: number
          best_day_count?: number
          best_day_date?: string | null
          best_streak?: number
          challenge_year?: number
          created_at?: string
          days_logged?: number
          final_total?: number
          goal?: number | null
          goal_reached?: boolean | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "year_end_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "year_end_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_progress"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      group_kettlebell_daily: {
        Row: {
          date: string | null
          minutes: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "kettlebell_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kettlebell_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_progress"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_progress: {
        Row: {
          days_logged: number | null
          display_name: string | null
          is_test: boolean | null
          progress_percent: number | null
          total_pushups: number | null
          user_id: string | null
          yearly_goal: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      archive_year_result: {
        Args: { _goal: number; _user_id: string; _year: number }
        Returns: undefined
      }
      can_use_kettlebell: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_demo_network: { Args: { _network_hash: string }; Returns: boolean }
      complete_goal_and_set_next: {
        Args: { _next_goal: number; _reached_goal: number }
        Returns: undefined
      }
      email_exists: { Args: { _email: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      kettlebell_effective_state: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      past_year_group_standings: {
        Args: { _year: number }
        Returns: {
          display_name: string
          final_rank: number
          total_pushups: number
          user_id: string
        }[]
      }
      same_cohort_user_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      start_year_with_goal: { Args: { _goal: number }; Returns: undefined }
      start_year_with_training: {
        Args: { _goal: number; _kb_level?: string; _kb_workouts?: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
