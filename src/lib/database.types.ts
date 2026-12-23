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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      valn_appointment_lines: {
        Row: {
          appointment_id: string
          base_cop: number
          category: string
          duration_min: number
          employee_id: string | null
          id: string
          name: string
          position: number
          quantity: number | null
          service_id: string
          unit: Json | null
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          base_cop: number
          category: string
          duration_min: number
          employee_id?: string | null
          id: string
          name: string
          position: number
          quantity?: number | null
          service_id: string
          unit?: Json | null
        }
        Update: {
          appointment_id?: string
          base_cop?: number
          category?: string
          duration_min?: number
          employee_id?: string | null
          id?: string
          name?: string
          position?: number
          quantity?: number | null
          service_id?: string
          unit?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "valn_appointment_lines_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "valn_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valn_appointment_lines_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "valn_categories"
            referencedColumns: ["name"]
          },
          {
            foreignKeyName: "valn_appointment_lines_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "valn_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valn_appointment_lines_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "valn_services"
            referencedColumns: ["id"]
          },
        ]
      }
      valn_appointments: {
        Row: {
          booking_key: string
          conflicts: NonNullable<Json>
          created_at: string
          email: string | null
          ends_at: string
          google_event_id: string
          id: string
          name: string
          phone: string
          position: number
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_key: string
          conflicts: NonNullable<Json>
          created_at: string
          email?: string | null
          ends_at: string
          google_event_id: string
          id: string
          name: string
          phone: string
          position: number
          starts_at: string
          status: string
          updated_at: string
        }
        Update: {
          booking_key?: string
          conflicts?: NonNullable<Json>
          created_at?: string
          email?: string | null
          ends_at?: string
          google_event_id?: string
          id?: string
          name?: string
          phone?: string
          position?: number
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      valn_audit: {
        Row: {
          action: string
          actor: string
          after_value: string
          at: string
          before_value: string
          entity: string
          entity_id: string
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          after_value: string
          at: string
          before_value: string
          entity: string
          entity_id: string
          id: string
          position: number
        }
        Update: {
          action?: string
          actor?: string
          after_value?: string
          at?: string
          before_value?: string
          entity?: string
          entity_id?: string
          id?: string
          position?: number
        }
        Relationships: []
      }
      valn_busy: {
        Row: {
          ends_at: string
          id: string
          position: number
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          id: string
          position: number
          starts_at: string
        }
        Update: {
          ends_at?: string
          id?: string
          position?: number
          starts_at?: string
        }
        Relationships: []
      }
      valn_categories: {
        Row: {
          description: string | null
          id: string
          image_id: string | null
          name: string
          position: number
          selection: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id: string
          image_id?: string | null
          name: string
          position: number
          selection: string
        }
        Update: {
          description?: string | null
          id?: string
          image_id?: string | null
          name?: string
          position?: number
          selection?: string
        }
        Relationships: []
      }
      valn_employees: {
        Row: {
          active: boolean
          color: string | null
          id: string
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          active: boolean
          color?: string | null
          id: string
          name: string
          position: number
        }
        Update: {
          active?: boolean
          color?: string | null
          id?: string
          name?: string
          position?: number
        }
        Relationships: []
      }
      valn_meta: {
        Row: {
          last_commit: string | null
          last_sync_at: string | null
          revision: number
          schema_version: number
          settings: NonNullable<Json>
          singleton: boolean
          sync_error: string | null
        }
        ComputedFields: never
        Insert: {
          last_commit?: string | null
          last_sync_at?: string | null
          revision: number
          schema_version: number
          settings: NonNullable<Json>
          singleton: boolean
          sync_error?: string | null
        }
        Update: {
          last_commit?: string | null
          last_sync_at?: string | null
          revision?: number
          schema_version?: number
          settings?: NonNullable<Json>
          singleton?: boolean
          sync_error?: string | null
        }
        Relationships: []
      }
      valn_payments: {
        Row: {
          amount_cop: number
          appointment_id: string | null
          created_at: string
          id: string
          position: number
          receipt_id: string | null
          record_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cop: number
          appointment_id?: string | null
          created_at: string
          id: string
          position: number
          receipt_id?: string | null
          record_id?: string | null
          status: string
          updated_at: string
        }
        Update: {
          amount_cop?: number
          appointment_id?: string | null
          created_at?: string
          id?: string
          position?: number
          receipt_id?: string | null
          record_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "valn_payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "valn_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valn_payments_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "valn_records"
            referencedColumns: ["id"]
          },
        ]
      }
      valn_record_lines: {
        Row: {
          base_cop: number
          category: string
          duration_min: number
          employee_id: string | null
          extra_cop: number
          id: string
          name: string
          position: number
          quantity: number | null
          record_id: string
          service_id: string
          total_cop: number | null
          unit: Json | null
        }
        ComputedFields: never
        Insert: {
          base_cop: number
          category: string
          duration_min: number
          employee_id?: string | null
          extra_cop: number
          id: string
          name: string
          position: number
          quantity?: number | null
          record_id: string
          service_id: string
          total_cop?: never
          unit?: Json | null
        }
        Update: {
          base_cop?: number
          category?: string
          duration_min?: number
          employee_id?: string | null
          extra_cop?: number
          id?: string
          name?: string
          position?: number
          quantity?: number | null
          record_id?: string
          service_id?: string
          total_cop?: never
          unit?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "valn_record_lines_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "valn_categories"
            referencedColumns: ["name"]
          },
          {
            foreignKeyName: "valn_record_lines_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "valn_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valn_record_lines_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "valn_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "valn_record_lines_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "valn_services"
            referencedColumns: ["id"]
          },
        ]
      }
      valn_records: {
        Row: {
          appointment_id: string | null
          collected_cop: number
          created_at: string
          id: string
          name: string
          phone: string
          position: number
          service_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          collected_cop: number
          created_at: string
          id: string
          name: string
          phone: string
          position: number
          service_date: string
          status: string
          updated_at: string
        }
        Update: {
          appointment_id?: string | null
          collected_cop?: number
          created_at?: string
          id?: string
          name?: string
          phone?: string
          position?: number
          service_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "valn_records_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "valn_appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      valn_services: {
        Row: {
          active: boolean
          base_cop: number
          category: string
          duration_min: number
          id: string
          name: string
          position: number
          unit: Json | null
        }
        ComputedFields: never
        Insert: {
          active: boolean
          base_cop: number
          category: string
          duration_min: number
          id: string
          name: string
          position: number
          unit?: Json | null
        }
        Update: {
          active?: boolean
          base_cop?: number
          category?: string
          duration_min?: number
          id?: string
          name?: string
          position?: number
          unit?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "valn_services_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "valn_categories"
            referencedColumns: ["name"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      valn_commit: {
        Args: { p_commit_id: string; p_state: Json }
        Returns: number
      }
      valn_health: { Args: Record<PropertyKey, never>; Returns: Json }
      valn_read_state: { Args: Record<PropertyKey, never>; Returns: Json }
      valn_valid_unit: { Args: { value: Json }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
