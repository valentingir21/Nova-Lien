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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_secrets: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          confirmed_at: string | null
          created_at: string
          dog_id: string
          duration_min: number
          equipment: string[]
          gps_url: string | null
          id: string
          package_id: string | null
          paid_at: string | null
          payment_method: string | null
          payment_status: string | null
          place_address: string | null
          place_id: string | null
          place_kind: string | null
          place_label: string | null
          pre_instructions: string | null
          price_cents: number | null
          reminder_sent_at: string | null
          starts_at: string
          status: string
          type: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          dog_id: string
          duration_min?: number
          equipment?: string[]
          gps_url?: string | null
          id?: string
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string | null
          place_address?: string | null
          place_id?: string | null
          place_kind?: string | null
          place_label?: string | null
          pre_instructions?: string | null
          price_cents?: number | null
          reminder_sent_at?: string | null
          starts_at: string
          status?: string
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          dog_id?: string
          duration_min?: number
          equipment?: string[]
          gps_url?: string | null
          id?: string
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string | null
          place_address?: string | null
          place_id?: string | null
          place_kind?: string | null
          place_label?: string | null
          pre_instructions?: string | null
          price_cents?: number | null
          reminder_sent_at?: string | null
          starts_at?: string
          status?: string
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          at: string
          field: string | null
          id: number
          new_value: Json | null
          old_value: Json | null
          row_id: string
          table_name: string
        }
        Insert: {
          action: string
          actor?: string | null
          at?: string
          field?: string | null
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          row_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor?: string | null
          at?: string
          field?: string | null
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          row_id?: string
          table_name?: string
        }
        Relationships: []
      }
      client_feedback: {
        Row: {
          between_text: string | null
          created_at: string
          difficulties: string | null
          dog_id: string
          exercises_done: string | null
          id: string
          questions: string | null
          rating: number | null
          read_by_admin_at: string | null
          report_id: string
          submitted_at: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          between_text?: string | null
          created_at?: string
          difficulties?: string | null
          dog_id: string
          exercises_done?: string | null
          id?: string
          questions?: string | null
          rating?: number | null
          read_by_admin_at?: string | null
          report_id: string
          submitted_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          between_text?: string | null
          created_at?: string
          difficulties?: string | null
          dog_id?: string
          exercises_done?: string | null
          id?: string
          questions?: string | null
          rating?: number | null
          read_by_admin_at?: string | null
          report_id?: string
          submitted_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_feedback_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_feedback_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: true
            referencedRelation: "session_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notifications: {
        Row: {
          body: string | null
          client_id: string
          created_at: string
          dedupe_key: string | null
          dog_id: string | null
          id: string
          kind: string
          read_at: string | null
          section: string | null
          title: string
          url: string | null
        }
        Insert: {
          body?: string | null
          client_id: string
          created_at?: string
          dedupe_key?: string | null
          dog_id?: string | null
          id?: string
          kind: string
          read_at?: string | null
          section?: string | null
          title: string
          url?: string | null
        }
        Update: {
          body?: string | null
          client_id?: string
          created_at?: string
          dedupe_key?: string | null
          dog_id?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          section?: string | null
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notifications_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      client_preferences: {
        Row: {
          client_id: string
          notify_email: boolean
          notify_sms: boolean
          onboarded_at: string | null
          resources_seen_at: string | null
          rgpd_consent_at: string | null
          rgpd_consent_version: string | null
          tour_done_at: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          client_id: string
          notify_email?: boolean
          notify_sms?: boolean
          onboarded_at?: string | null
          resources_seen_at?: string | null
          rgpd_consent_at?: string | null
          rgpd_consent_version?: string | null
          tour_done_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          client_id?: string
          notify_email?: boolean
          notify_sms?: boolean
          onboarded_at?: string | null
          resources_seen_at?: string | null
          rgpd_consent_at?: string | null
          rgpd_consent_version?: string | null
          tour_done_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_preferences_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_requests: {
        Row: {
          admin_note: string | null
          appointment_id: string | null
          availability: string | null
          body: string | null
          client_id: string
          created_at: string
          created_by: string | null
          dog_id: string | null
          handled_at: string | null
          id: string
          kind: string
          outcome: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          admin_note?: string | null
          appointment_id?: string | null
          availability?: string | null
          body?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          dog_id?: string | null
          handled_at?: string | null
          id?: string
          kind: string
          outcome?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_note?: string | null
          appointment_id?: string | null
          availability?: string | null
          body?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          dog_id?: string | null
          handled_at?: string | null
          id?: string
          kind?: string
          outcome?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_requests_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_requests_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          activated_at: string | null
          address: string | null
          archived_at: string | null
          bilan_date: string | null
          contact_preference: string | null
          created_at: string
          daily_caregiver: string | null
          discovery_source: string | null
          email: string | null
          first_dog: boolean | null
          first_name: string
          household: string | null
          housing: string | null
          id: string
          invited_at: string | null
          is_demo: boolean
          last_name: string
          phone: string | null
          previous_educator: string | null
          recent_changes: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          activated_at?: string | null
          address?: string | null
          archived_at?: string | null
          bilan_date?: string | null
          contact_preference?: string | null
          created_at?: string
          daily_caregiver?: string | null
          discovery_source?: string | null
          email?: string | null
          first_dog?: boolean | null
          first_name: string
          household?: string | null
          housing?: string | null
          id?: string
          invited_at?: string | null
          is_demo?: boolean
          last_name?: string
          phone?: string | null
          previous_educator?: string | null
          recent_changes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activated_at?: string | null
          address?: string | null
          archived_at?: string | null
          bilan_date?: string | null
          contact_preference?: string | null
          created_at?: string
          daily_caregiver?: string | null
          discovery_source?: string | null
          email?: string | null
          first_dog?: boolean | null
          first_name?: string
          household?: string | null
          housing?: string | null
          id?: string
          invited_at?: string | null
          is_demo?: boolean
          last_name?: string
          phone?: string | null
          previous_educator?: string | null
          recent_changes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      contact_requests: {
        Row: {
          address: string | null
          availability: Json
          client_id: string | null
          consent_at: string | null
          created_at: string
          dog_age: string | null
          dog_breed: string | null
          dog_id: string | null
          dog_name: string | null
          dog_neutered: boolean | null
          dog_sex: string | null
          email: string | null
          email_status: string | null
          full_name: string
          id: string
          is_demo: boolean
          last_contact_at: string
          message: string | null
          notes: string | null
          phone: string | null
          services: string[]
          source: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          availability?: Json
          client_id?: string | null
          consent_at?: string | null
          created_at?: string
          dog_age?: string | null
          dog_breed?: string | null
          dog_id?: string | null
          dog_name?: string | null
          dog_neutered?: boolean | null
          dog_sex?: string | null
          email?: string | null
          email_status?: string | null
          full_name: string
          id?: string
          is_demo?: boolean
          last_contact_at?: string
          message?: string | null
          notes?: string | null
          phone?: string | null
          services?: string[]
          source?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          availability?: Json
          client_id?: string | null
          consent_at?: string | null
          created_at?: string
          dog_age?: string | null
          dog_breed?: string | null
          dog_id?: string | null
          dog_name?: string | null
          dog_neutered?: boolean | null
          dog_sex?: string | null
          email?: string | null
          email_status?: string | null
          full_name?: string
          id?: string
          is_demo?: boolean
          last_contact_at?: string
          message?: string | null
          notes?: string | null
          phone?: string | null
          services?: string[]
          source?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_requests_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      dogs: {
        Row: {
          adoption_age: string | null
          age_text: string | null
          archived_at: string | null
          basics: Json
          birth_date: string | null
          breed: string | null
          client_id: string
          created_at: string
          development: Json
          dislikes: string | null
          health: string | null
          household_members: string[]
          id: string
          life_rules: Json
          likes: string | null
          name: string
          needs: Json
          photo_path: string | null
          sex: string | null
          sterilized: boolean | null
          updated_at: string
          updated_by: string | null
          vet: string | null
          vet_check_needed: boolean | null
          vet_phone: string | null
          weight: string | null
        }
        Insert: {
          adoption_age?: string | null
          age_text?: string | null
          archived_at?: string | null
          basics?: Json
          birth_date?: string | null
          breed?: string | null
          client_id: string
          created_at?: string
          development?: Json
          dislikes?: string | null
          health?: string | null
          household_members?: string[]
          id?: string
          life_rules?: Json
          likes?: string | null
          name: string
          needs?: Json
          photo_path?: string | null
          sex?: string | null
          sterilized?: boolean | null
          updated_at?: string
          updated_by?: string | null
          vet?: string | null
          vet_check_needed?: boolean | null
          vet_phone?: string | null
          weight?: string | null
        }
        Update: {
          adoption_age?: string | null
          age_text?: string | null
          archived_at?: string | null
          basics?: Json
          birth_date?: string | null
          breed?: string | null
          client_id?: string
          created_at?: string
          development?: Json
          dislikes?: string | null
          health?: string | null
          household_members?: string[]
          id?: string
          life_rules?: Json
          likes?: string | null
          name?: string
          needs?: Json
          photo_path?: string | null
          sex?: string | null
          sterilized?: boolean | null
          updated_at?: string
          updated_by?: string | null
          vet?: string | null
          vet_check_needed?: boolean | null
          vet_phone?: string | null
          weight?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dogs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_exercise_changes: {
        Row: {
          actor: string | null
          created_at: string
          dog_id: string
          exercise_id: string
          field: string
          id: number
          new_value: Json | null
          old_value: Json | null
        }
        Insert: {
          actor?: string | null
          created_at?: string
          dog_id: string
          exercise_id: string
          field: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          dog_id?: string
          exercise_id?: string
          field?: string
          id?: never
          new_value?: Json | null
          old_value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "duo_exercise_changes_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duo_exercise_changes_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "duo_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_exercises: {
        Row: {
          category: string | null
          closed_at: string | null
          created_at: string
          current_level: number | null
          dog_id: string
          duration_label: string | null
          duration_minutes: number | null
          end_date: string | null
          frequency_label: string | null
          frequency_target: number
          frequency_type: string
          id: string
          instructions: string | null
          level_label: string | null
          position: number
          report_id: string | null
          resource_id: string | null
          start_date: string
          status: string
          template_id: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          category?: string | null
          closed_at?: string | null
          created_at?: string
          current_level?: number | null
          dog_id: string
          duration_label?: string | null
          duration_minutes?: number | null
          end_date?: string | null
          frequency_label?: string | null
          frequency_target?: number
          frequency_type?: string
          id?: string
          instructions?: string | null
          level_label?: string | null
          position?: number
          report_id?: string | null
          resource_id?: string | null
          start_date?: string
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string | null
          closed_at?: string | null
          created_at?: string
          current_level?: number | null
          dog_id?: string
          duration_label?: string | null
          duration_minutes?: number | null
          end_date?: string | null
          frequency_label?: string | null
          frequency_target?: number
          frequency_type?: string
          id?: string
          instructions?: string | null
          level_label?: string | null
          position?: number
          report_id?: string | null
          resource_id?: string | null
          start_date?: string
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "duo_exercises_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duo_exercises_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "session_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duo_exercises_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duo_exercises_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "exercise_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_objectives: {
        Row: {
          burden: string | null
          commitment: string[]
          dog_id: string
          expectations: string[]
          expectations_other: string | null
          feelings: string[]
          feelings_other: string | null
          love_text: string | null
          priorities: string[]
          priorities_other: string | null
          three_words: string | null
          top_expectation: string | null
          updated_at: string
          updated_by: string | null
          worries: string | null
        }
        Insert: {
          burden?: string | null
          commitment?: string[]
          dog_id: string
          expectations?: string[]
          expectations_other?: string | null
          feelings?: string[]
          feelings_other?: string | null
          love_text?: string | null
          priorities?: string[]
          priorities_other?: string | null
          three_words?: string | null
          top_expectation?: string | null
          updated_at?: string
          updated_by?: string | null
          worries?: string | null
        }
        Update: {
          burden?: string | null
          commitment?: string[]
          dog_id?: string
          expectations?: string[]
          expectations_other?: string | null
          feelings?: string[]
          feelings_other?: string | null
          love_text?: string | null
          priorities?: string[]
          priorities_other?: string | null
          three_words?: string | null
          top_expectation?: string | null
          updated_at?: string
          updated_by?: string | null
          worries?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "duo_objectives_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: true
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_pauses: {
        Row: {
          created_at: string
          created_by: string | null
          dog_id: string
          end_date: string
          id: string
          reason: string | null
          start_date: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dog_id: string
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dog_id?: string
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "duo_pauses_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_problem_private: {
        Row: {
          dog_id: string
          human_attitude: string | null
          problem_id: string
          updated_at: string
          updated_by: string | null
          visible_to_client: boolean
        }
        Insert: {
          dog_id: string
          human_attitude?: string | null
          problem_id: string
          updated_at?: string
          updated_by?: string | null
          visible_to_client?: boolean
        }
        Update: {
          dog_id?: string
          human_attitude?: string | null
          problem_id?: string
          updated_at?: string
          updated_by?: string | null
          visible_to_client?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "duo_problem_private_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duo_problem_private_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: true
            referencedRelation: "duo_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      duo_problems: {
        Row: {
          actions_taken: string | null
          created_at: string
          dog_id: string
          id: string
          mental_load: number | null
          position: number
          problem: string
          since: string | null
          situations: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          actions_taken?: string | null
          created_at?: string
          dog_id: string
          id?: string
          mental_load?: number | null
          position?: number
          problem?: string
          since?: string | null
          situations?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          actions_taken?: string | null
          created_at?: string
          dog_id?: string
          id?: string
          mental_load?: number | null
          position?: number
          problem?: string
          since?: string | null
          situations?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "duo_problems_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_day_plans: {
        Row: {
          dog_id: string
          exercise_id: string
          updated_at: string
          updated_by: string | null
          weekdays: number[]
        }
        Insert: {
          dog_id: string
          exercise_id: string
          updated_at?: string
          updated_by?: string | null
          weekdays?: number[]
        }
        Update: {
          dog_id?: string
          exercise_id?: string
          updated_at?: string
          updated_by?: string | null
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "exercise_day_plans_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_day_plans_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: true
            referencedRelation: "duo_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_logs: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          dog_id: string
          done_by: string | null
          exercise_id: string
          feeling: string | null
          id: string
          media_kind: string | null
          media_path: string | null
          note: string | null
          op_id: string | null
          slot: number
          source: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          dog_id: string
          done_by?: string | null
          exercise_id: string
          feeling?: string | null
          id?: string
          media_kind?: string | null
          media_path?: string | null
          note?: string | null
          op_id?: string | null
          slot?: number
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          dog_id?: string
          done_by?: string | null
          exercise_id?: string
          feeling?: string | null
          id?: string
          media_kind?: string | null
          media_path?: string | null
          note?: string | null
          op_id?: string | null
          slot?: number
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_logs_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "duo_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_messages: {
        Row: {
          author_id: string | null
          author_role: string
          body: string | null
          created_at: string
          dog_id: string
          id: string
          media_kind: string | null
          media_path: string | null
          thread_id: string
        }
        Insert: {
          author_id?: string | null
          author_role?: string
          body?: string | null
          created_at?: string
          dog_id: string
          id?: string
          media_kind?: string | null
          media_path?: string | null
          thread_id: string
        }
        Update: {
          author_id?: string | null
          author_role?: string
          body?: string | null
          created_at?: string
          dog_id?: string
          id?: string
          media_kind?: string | null
          media_path?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_messages_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "exercise_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_template_levels: {
        Row: {
          advance_criteria: string | null
          back_criteria: string | null
          context: string | null
          created_at: string
          id: string
          name: string
          position: number
          template_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          advance_criteria?: string | null
          back_criteria?: string | null
          context?: string | null
          created_at?: string
          id?: string
          name?: string
          position?: number
          template_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          advance_criteria?: string | null
          back_criteria?: string | null
          context?: string | null
          created_at?: string
          id?: string
          name?: string
          position?: number
          template_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_template_levels_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "exercise_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_template_media: {
        Row: {
          created_at: string
          id: string
          position: number
          resource_id: string
          template_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          position?: number
          resource_id: string
          template_id: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          resource_id?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_template_media_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_template_media_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "exercise_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_template_steps: {
        Row: {
          body: string
          created_at: string
          id: string
          media_resource_id: string | null
          position: number
          template_id: string
          tip: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          media_resource_id?: string | null
          position?: number
          template_id: string
          tip?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          media_resource_id?: string | null
          position?: number
          template_id?: string
          tip?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_template_steps_media_resource_id_fkey"
            columns: ["media_resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_template_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "exercise_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_templates: {
        Row: {
          category: string | null
          common_mistakes: string | null
          created_at: string
          duration_minutes: number | null
          easier_variant: string | null
          equipment: string[]
          frequency_target: number
          frequency_type: string
          harder_variant: string | null
          id: string
          is_demo: boolean
          is_example: boolean
          objective: string | null
          position: number
          resource_id: string | null
          setup: string | null
          status: string
          stop_if: string | null
          stress_signals: string | null
          success_criteria: string | null
          title: string
          updated_at: string
          updated_by: string | null
          why: string | null
        }
        Insert: {
          category?: string | null
          common_mistakes?: string | null
          created_at?: string
          duration_minutes?: number | null
          easier_variant?: string | null
          equipment?: string[]
          frequency_target?: number
          frequency_type?: string
          harder_variant?: string | null
          id?: string
          is_demo?: boolean
          is_example?: boolean
          objective?: string | null
          position?: number
          resource_id?: string | null
          setup?: string | null
          status?: string
          stop_if?: string | null
          stress_signals?: string | null
          success_criteria?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          why?: string | null
        }
        Update: {
          category?: string | null
          common_mistakes?: string | null
          created_at?: string
          duration_minutes?: number | null
          easier_variant?: string | null
          equipment?: string[]
          frequency_target?: number
          frequency_type?: string
          harder_variant?: string | null
          id?: string
          is_demo?: boolean
          is_example?: boolean
          objective?: string | null
          position?: number
          resource_id?: string | null
          setup?: string | null
          status?: string
          stop_if?: string | null
          stress_signals?: string | null
          success_criteria?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_templates_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_threads: {
        Row: {
          admin_read_at: string | null
          client_read_at: string | null
          created_at: string
          created_by: string | null
          decision: string | null
          dog_id: string
          exercise_id: string
          id: string
          kind: string
          resolved_at: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          admin_read_at?: string | null
          client_read_at?: string | null
          created_at?: string
          created_by?: string | null
          decision?: string | null
          dog_id: string
          exercise_id: string
          id?: string
          kind: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_read_at?: string | null
          client_read_at?: string | null
          created_at?: string
          created_by?: string | null
          decision?: string | null
          dog_id?: string
          exercise_id?: string
          id?: string
          kind?: string
          resolved_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_threads_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_threads_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "duo_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          caption: string | null
          created_at: string
          dog_id: string
          external_url: string | null
          feedback_id: string | null
          id: string
          kind: string
          report_id: string | null
          storage_path: string | null
          uploaded_by: string | null
          visible_to_client: boolean
        }
        Insert: {
          caption?: string | null
          created_at?: string
          dog_id: string
          external_url?: string | null
          feedback_id?: string | null
          id?: string
          kind: string
          report_id?: string | null
          storage_path?: string | null
          uploaded_by?: string | null
          visible_to_client?: boolean
        }
        Update: {
          caption?: string | null
          created_at?: string
          dog_id?: string
          external_url?: string | null
          feedback_id?: string | null
          id?: string
          kind?: string
          report_id?: string | null
          storage_path?: string | null
          uploaded_by?: string | null
          visible_to_client?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "media_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "client_feedback"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "session_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          auto_key: string | null
          created_at: string
          day: string
          description: string | null
          dog_id: string
          exercise_id: string | null
          id: string
          kind: string
          report_id: string | null
          title: string
        }
        Insert: {
          auto_key?: string | null
          created_at?: string
          day?: string
          description?: string | null
          dog_id: string
          exercise_id?: string | null
          id?: string
          kind?: string
          report_id?: string | null
          title: string
        }
        Update: {
          auto_key?: string | null
          created_at?: string
          day?: string
          description?: string | null
          dog_id?: string
          exercise_id?: string | null
          id?: string
          kind?: string
          report_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "duo_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "session_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          channel: string
          created_at: string
          dedupe_key: string | null
          error: string | null
          id: number
          kind: string
          recipient: string | null
          related_id: string | null
          status: string
          subject: string | null
        }
        Insert: {
          channel?: string
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          id?: never
          kind: string
          recipient?: string | null
          related_id?: string | null
          status: string
          subject?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          id?: never
          kind?: string
          recipient?: string | null
          related_id?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      packages: {
        Row: {
          amount_cents: number
          catalog_id: string | null
          created_at: string
          dog_id: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          payment_status: string
          purchase_date: string
          sessions_count: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          amount_cents?: number
          catalog_id?: string | null
          created_at?: string
          dog_id: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          purchase_date?: string
          sessions_count: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount_cents?: number
          catalog_id?: string | null
          created_at?: string
          dog_id?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          purchase_date?: string
          sessions_count?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_catalog_fk"
            columns: ["catalog_id"]
            isOneToOne: false
            referencedRelation: "service_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          address: string | null
          archived_at: string | null
          created_at: string
          gps_url: string | null
          id: string
          instructions: string | null
          is_demo: boolean
          kind: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          gps_url?: string | null
          id?: string
          instructions?: string | null
          is_demo?: boolean
          kind?: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          gps_url?: string | null
          id?: string
          instructions?: string | null
          is_demo?: boolean
          kind?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      private_notes: {
        Row: {
          dog_id: string
          free_text: string | null
          observations: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          dog_id: string
          free_text?: string | null
          observations?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          dog_id?: string
          free_text?: string | null
          observations?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "private_notes_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: true
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_checkins: {
        Row: {
          created_at: string
          created_by: string | null
          dog_id: string
          id: string
          problem_id: string
          value: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dog_id: string
          id?: string
          problem_id: string
          value: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dog_id?: string
          id?: string
          problem_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "problem_checkins_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_checkins_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "duo_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          client_id: string | null
          created_at: string
          display_name: string | null
          id: string
          role: string
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          role?: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          client_id: string
          created_at: string
          endpoint: string
          failures: number
          id: string
          last_success_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          client_id: string
          created_at?: string
          endpoint: string
          failures?: number
          id?: string
          last_success_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          auth?: string
          client_id?: string
          created_at?: string
          endpoint?: string
          failures?: number
          id?: string
          last_success_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_preferences: {
        Row: {
          at_time: string
          client_id: string
          enabled: boolean
          updated_at: string
          updated_by: string | null
          via_email: boolean
          via_push: boolean
          weekdays: number[]
        }
        Insert: {
          at_time?: string
          client_id: string
          enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          via_email?: boolean
          via_push?: boolean
          weekdays?: number[]
        }
        Update: {
          at_time?: string
          client_id?: string
          enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          via_email?: boolean
          via_push?: boolean
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "reminder_preferences_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      report_private_notes: {
        Row: {
          content: string | null
          report_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          content?: string | null
          report_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string | null
          report_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_private_notes_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: true
            referencedRelation: "session_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_assignments: {
        Row: {
          created_at: string
          dog_id: string
          resource_id: string
        }
        Insert: {
          created_at?: string
          dog_id: string
          resource_id: string
        }
        Update: {
          created_at?: string
          dog_id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_assignments_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_assignments_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_favorites: {
        Row: {
          client_id: string
          created_at: string
          resource_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          resource_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_favorites_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_favorites_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          category: string | null
          content: Json
          created_at: string
          description: string | null
          external_url: string | null
          id: string
          is_demo: boolean
          is_troubleshooting: boolean
          kind: string
          published: boolean
          storage_path: string | null
          title: string
          updated_at: string
          updated_by: string | null
          visibility: string
        }
        Insert: {
          category?: string | null
          content?: Json
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          is_demo?: boolean
          is_troubleshooting?: boolean
          kind: string
          published?: boolean
          storage_path?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          visibility?: string
        }
        Update: {
          category?: string | null
          content?: Json
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          is_demo?: boolean
          is_troubleshooting?: boolean
          kind?: string
          published?: boolean
          storage_path?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          visibility?: string
        }
        Relationships: []
      }
      service_catalog: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          discount_pct: number
          highlighted: boolean
          id: string
          kind: string
          position: number
          price_cents: number
          sessions_count: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_pct?: number
          highlighted?: boolean
          id?: string
          kind: string
          position?: number
          price_cents: number
          sessions_count?: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_pct?: number
          highlighted?: boolean
          id?: string
          kind?: string
          position?: number
          price_cents?: number
          sessions_count?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      session_reports: {
        Row: {
          appointment_id: string | null
          attendees: string | null
          context: string | null
          created_at: string
          dog_id: string
          equipment: string | null
          goal: string | null
          id: string
          mood_energy: number | null
          next_appointment_id: string | null
          observations: string | null
          place_label: string | null
          published_at: string | null
          scheduled_publish_at: string | null
          session_date: string
          session_number: number | null
          session_total: number | null
          status: string
          stress_level: string | null
          troubleshooting_resource_id: string | null
          updated_at: string
          updated_by: string | null
          vigilance: string | null
          wins: string | null
          worked_details: string | null
          worked_themes: string[]
        }
        Insert: {
          appointment_id?: string | null
          attendees?: string | null
          context?: string | null
          created_at?: string
          dog_id: string
          equipment?: string | null
          goal?: string | null
          id?: string
          mood_energy?: number | null
          next_appointment_id?: string | null
          observations?: string | null
          place_label?: string | null
          published_at?: string | null
          scheduled_publish_at?: string | null
          session_date?: string
          session_number?: number | null
          session_total?: number | null
          status?: string
          stress_level?: string | null
          troubleshooting_resource_id?: string | null
          updated_at?: string
          updated_by?: string | null
          vigilance?: string | null
          wins?: string | null
          worked_details?: string | null
          worked_themes?: string[]
        }
        Update: {
          appointment_id?: string | null
          attendees?: string | null
          context?: string | null
          created_at?: string
          dog_id?: string
          equipment?: string | null
          goal?: string | null
          id?: string
          mood_energy?: number | null
          next_appointment_id?: string | null
          observations?: string | null
          place_label?: string | null
          published_at?: string | null
          scheduled_publish_at?: string | null
          session_date?: string
          session_number?: number | null
          session_total?: number | null
          status?: string
          stress_level?: string | null
          troubleshooting_resource_id?: string | null
          updated_at?: string
          updated_by?: string | null
          vigilance?: string | null
          wins?: string | null
          worked_details?: string | null
          worked_themes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "session_reports_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_reports_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_reports_next_appointment_id_fkey"
            columns: ["next_appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_reports_troubleshooting_resource_id_fkey"
            columns: ["troubleshooting_resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          admin_block_email: boolean
          admin_digest_enabled: boolean
          admin_digest_hour: number
          admin_notify_email: string | null
          allow_self_signup: boolean
          cancellation_policy: string
          contact_retention_years: number
          google_review_url: string | null
          id: number
          reminders_enabled: boolean
          response_delay_text: string
          retention_years: number
          updated_at: string
          updated_by: string | null
          vat_exempt: boolean
          vat_mention: string
        }
        Insert: {
          admin_block_email?: boolean
          admin_digest_enabled?: boolean
          admin_digest_hour?: number
          admin_notify_email?: string | null
          allow_self_signup?: boolean
          cancellation_policy?: string
          contact_retention_years?: number
          google_review_url?: string | null
          id?: number
          reminders_enabled?: boolean
          response_delay_text?: string
          retention_years?: number
          updated_at?: string
          updated_by?: string | null
          vat_exempt?: boolean
          vat_mention?: string
        }
        Update: {
          admin_block_email?: boolean
          admin_digest_enabled?: boolean
          admin_digest_hour?: number
          admin_notify_email?: string | null
          allow_self_signup?: boolean
          cancellation_policy?: string
          contact_retention_years?: number
          google_review_url?: string | null
          id?: number
          reminders_enabled?: boolean
          response_delay_text?: string
          retention_years?: number
          updated_at?: string
          updated_by?: string | null
          vat_exempt?: boolean
          vat_mention?: string
        }
        Relationships: []
      }
      templates: {
        Row: {
          body: string | null
          created_at: string
          duration: string | null
          frequency: string | null
          id: string
          is_demo: boolean
          kind: string
          level: string | null
          position: number
          resource_id: string | null
          section: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          duration?: string | null
          frequency?: string | null
          id?: string
          is_demo?: boolean
          kind: string
          level?: string | null
          position?: number
          resource_id?: string | null
          section?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          duration?: string | null
          frequency?: string | null
          id?: string
          is_demo?: boolean
          kind?: string
          level?: string | null
          position?: number
          resource_id?: string | null
          section?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "templates_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          author_name: string
          client_id: string | null
          content: string
          created_at: string
          dog_id: string | null
          dog_name: string | null
          id: string
          published_at: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          author_name: string
          client_id?: string | null
          content: string
          created_at?: string
          dog_id?: string | null
          dog_name?: string | null
          id?: string
          published_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          author_name?: string
          client_id?: string | null
          content?: string
          created_at?: string
          dog_id?: string | null
          dog_name?: string | null
          id?: string
          published_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "testimonials_dog_id_fkey"
            columns: ["dog_id"]
            isOneToOne: false
            referencedRelation: "dogs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_appointment: { Args: { appointment: string }; Returns: undefined }
      log_exercise: {
        Args: {
          p_day: string
          p_done_by?: string
          p_exercise: string
          p_feeling?: string
          p_note?: string
          p_op: string
          p_slot?: number
          p_source?: string
        }
        Returns: string
      }
      patch_json_field: {
        Args: { col: string; k: string; row_key: string; tbl: string; v: Json }
        Returns: string
      }
      profile_name: { Args: { uid: string }; Returns: string }
      search_duos: {
        Args: { filter?: string; lim?: number; off?: number; q?: string }
        Returns: {
          activated_at: string
          archived_at: string
          client_first_name: string
          client_id: string
          client_last_name: string
          dog_id: string
          dog_name: string
          email: string
          invited_at: string
          next_appointment: string
          package_total: number
          package_used: number
          phone: string
          photo_path: string
          total_count: number
        }[]
      }
      update_my_contact: {
        Args: { p_address: string; p_phone: string; p_preference: string }
        Returns: undefined
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
