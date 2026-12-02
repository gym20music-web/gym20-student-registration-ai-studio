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
    PostgrestVersion: "14.18"
  }
  gym20: {
    Tables: {
      admin_exercise_push_deliveries: {
        Row: {
          completed_at: string
          exercise_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at: string
          exercise_id: string
          sent_at?: string
        }
        Update: {
          completed_at?: string
          exercise_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_exercise_push_deliveries_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "student_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_group_exercise_push_deliveries: {
        Row: {
          completed_at: string
          exercise_id: string
          sent_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at: string
          exercise_id: string
          sent_at?: string
          student_id: string
        }
        Update: {
          completed_at?: string
          exercise_id?: string
          sent_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_group_exercise_push_deliveries_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "group_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_group_exercise_push_deliveries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          last_seen_at: string
          owner_id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          owner_id: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          owner_id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_push_subscriptions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          enrollment_id: string | null
          id: string
          notes: string | null
          session_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          session_id: string
          status?: string
          student_id: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          session_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      class_session_styles: {
        Row: {
          created_at: string
          enrollment_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_session_styles_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_session_styles_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          coach_name: string | null
          course_id: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          enrollment_id: string | null
          id: string
          notes: string | null
          schedule_version_id: string | null
          session_number: number | null
          starts_at: string
          status: string
          term_id: string | null
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          coach_name?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          schedule_version_id?: string | null
          session_number?: number | null
          starts_at: string
          status?: string
          term_id?: string | null
          venue?: string | null
        }
        Update: {
          coach_name?: string | null
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          schedule_version_id?: string | null
          session_number?: number | null
          starts_at?: string
          status?: string
          term_id?: string | null
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_schedule_version_id_fkey"
            columns: ["schedule_version_id"]
            isOneToOne: false
            referencedRelation: "term_schedule_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          class_type: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          class_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          class_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          age_group: string
          class_type: string
          course_id: string
          created_at: string
          end_date: string | null
          id: string
          package_type: string
          start_date: string
          status: string
          student_id: string
          total_sessions: number | null
        }
        ComputedFields: never
        Insert: {
          age_group?: string
          class_type?: string
          course_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          package_type?: string
          start_date?: string
          status?: string
          student_id: string
          total_sessions?: number | null
        }
        Update: {
          age_group?: string
          class_type?: string
          course_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          package_type?: string
          start_date?: string
          status?: string
          student_id?: string
          total_sessions?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_group_members: {
        Row: {
          created_at: string
          group_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "exercise_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_group_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_groups: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_exercise_completions: {
        Row: {
          completed_at: string
          exercise_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          exercise_id: string
          student_id: string
        }
        Update: {
          completed_at?: string
          exercise_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_exercise_completions_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "group_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_exercise_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      group_exercises: {
        Row: {
          created_at: string
          group_id: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          title: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_exercises_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "exercise_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_toman: number
          created_at: string
          created_by: string | null
          enrollment_id: string | null
          id: string
          notes: string | null
          payment_method: string
          reference: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount_toman: number
          created_at?: string
          created_by?: string | null
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string
          reference?: string | null
          status?: string
          student_id: string
        }
        Update: {
          amount_toman?: number
          created_at?: string
          created_by?: string | null
          enrollment_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string
          reference?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          is_active: boolean
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          is_active?: boolean
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          is_active?: boolean
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      public_registration_requests: {
        Row: {
          age_group: string
          birth_date: string | null
          class_type: string
          converted_at: string | null
          converted_by: string | null
          converted_student_id: string | null
          course_id: string | null
          created_at: string
          full_name: string
          id: string
          notes: string | null
          package_type: string
          payment_confirmed: boolean
          phone: string
          selected_styles: string[]
          status: string
          total_sessions: number
        }
        ComputedFields: never
        Insert: {
          age_group?: string
          birth_date?: string | null
          class_type: string
          converted_at?: string | null
          converted_by?: string | null
          converted_student_id?: string | null
          course_id?: string | null
          created_at?: string
          full_name: string
          id?: string
          notes?: string | null
          package_type?: string
          payment_confirmed?: boolean
          phone: string
          selected_styles?: string[]
          status?: string
          total_sessions: number
        }
        Update: {
          age_group?: string
          birth_date?: string | null
          class_type?: string
          converted_at?: string | null
          converted_by?: string | null
          converted_student_id?: string | null
          course_id?: string | null
          created_at?: string
          full_name?: string
          id?: string
          notes?: string | null
          package_type?: string
          payment_confirmed?: boolean
          phone?: string
          selected_styles?: string[]
          status?: string
          total_sessions?: number
        }
        Relationships: [
          {
            foreignKeyName: "public_registration_requests_converted_by_fkey"
            columns: ["converted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_registration_requests_converted_student_id_fkey"
            columns: ["converted_student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_registration_requests_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "site_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_exercises: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          is_completed: boolean
          student_id: string
          term_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          student_id: string
          term_id?: string | null
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          student_id?: string
          term_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_exercises_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_exercises_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      student_payments: {
        Row: {
          amount_toman: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          paid_at: string
          payment_method: string
          reference: string | null
          student_id: string
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          amount_toman: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payment_method?: string
          reference?: string | null
          student_id: string
          transaction_type: string
        }
        Update: {
          amount_toman?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payment_method?: string
          reference?: string | null
          student_id?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_public_links: {
        Row: {
          code: string
          created_at: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_public_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_push_deliveries: {
        Row: {
          id: string
          reminder_kind: string
          sent_at: string
          session_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reminder_kind: string
          sent_at?: string
          session_id: string
          student_id: string
        }
        Update: {
          id?: string
          reminder_kind?: string
          sent_at?: string
          session_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_push_deliveries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_push_deliveries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          last_seen_at: string
          p256dh: string
          student_id: string
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          p256dh: string
          student_id: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          p256dh?: string
          student_id?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_push_subscriptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_push_vapid: {
        Row: {
          created_at: string
          id: number
          private_key: string
          public_key: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          private_key: string
          public_key: string
          subject?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: number
          private_key?: string
          public_key?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_terms: {
        Row: {
          created_at: string
          created_by: string | null
          default_venue: string | null
          duration_minutes: number
          end_date: string | null
          id: string
          published_version_id: string | null
          schedule_mode: string
          start_date: string | null
          status: string
          student_id: string
          term_name: string
          term_order: number | null
          total_sessions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          default_venue?: string | null
          duration_minutes?: number
          end_date?: string | null
          id?: string
          published_version_id?: string | null
          schedule_mode?: string
          start_date?: string | null
          status?: string
          student_id: string
          term_name: string
          term_order?: number | null
          total_sessions?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_venue?: string | null
          duration_minutes?: number
          end_date?: string | null
          id?: string
          published_version_id?: string | null
          schedule_mode?: string
          start_date?: string | null
          status?: string
          student_id?: string
          term_name?: string
          term_order?: number | null
          total_sessions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_terms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_terms_published_version_fkey"
            columns: ["published_version_id"]
            isOneToOne: false
            referencedRelation: "term_schedule_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_terms_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          birth_date: string | null
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          full_name: string
          id?: string
          is_active?: boolean
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      term_enrollments: {
        Row: {
          created_at: string
          enrollment_id: string
          term_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id: string
          term_id: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string
          term_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "term_enrollments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "term_enrollments_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      term_schedule_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          published_at: string | null
          status: string
          term_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          published_at?: string | null
          status?: string
          term_id: string
          version_number: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          published_at?: string | null
          status?: string
          term_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "term_schedule_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "term_schedule_versions_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "student_terms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      convert_registration_request: {
        Args: { p_request_id: string }
        Returns: {
          enrollment_count: number
          student_id: string
        }[]
      }
      create_student_public_link: {
        Args: { p_student_id: string }
        Returns: string
      }
      create_student_term: {
        Args: {
          p_default_venue: string
          p_duration_minutes: number
          p_end_date: string
          p_enrollment_ids: string[]
          p_schedule_mode: string
          p_start_date: string
          p_student_id: string
          p_term_name: string
          p_total_sessions: number
        }
        Returns: {
          draft_version_id: string
          term_id: string
        }[]
      }
      create_term_draft_from_published: {
        Args: { p_term_id: string }
        Returns: string
      }
      create_term_edit_draft: { Args: { p_term_id: string }; Returns: string }
      get_student_exercises_by_code: { Args: { p_code: string }; Returns: Json }
      get_student_public_link: {
        Args: { p_student_id: string }
        Returns: string
      }
      get_student_public_schedule_by_code: {
        Args: { p_code: string }
        Returns: Json
      }
      is_active_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      public_registration_courses: {
        Args: Record<PropertyKey, never>
        Returns: {
          class_type: string
          description: string
          id: string
          name: string
        }[]
      }
      publish_term_schedule: {
        Args: { p_term_id: string; p_version_id: string }
        Returns: undefined
      }
      replace_term_draft_sessions: {
        Args: { p_sessions: Json; p_version_id: string }
        Returns: number
      }
      set_student_exercise_completion: {
        Args: { p_code: string; p_completed: boolean; p_exercise_id: string }
        Returns: boolean
      }
      set_student_group_exercise_completion: {
        Args: { p_code: string; p_completed: boolean; p_exercise_id: string }
        Returns: boolean
      }
      submit_public_registration: {
        Args: {
          p_age_group: string
          p_birth_date: string
          p_class_type: string
          p_full_name: string
          p_notes: string
          p_payment_confirmed: boolean
          p_phone: string
          p_selected_styles: string[]
          p_total_sessions: number
        }
        Returns: string
      }
      update_registration_request_status: {
        Args: { p_request_id: string; p_status: string }
        Returns: undefined
      }
      verify_student_push_cron_secret: {
        Args: { p_secret: string }
        Returns: boolean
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
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_student_exercises_by_code: { Args: { p_code: string }; Returns: Json }
      get_student_public_schedule_by_code: {
        Args: { p_code: string }
        Returns: Json
      }
      set_student_exercise_completion: {
        Args: { p_code: string; p_completed: boolean; p_exercise_id: string }
        Returns: boolean
      }
      set_student_group_exercise_completion: {
        Args: { p_code: string; p_completed: boolean; p_exercise_id: string }
        Returns: boolean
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
  gym20: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
