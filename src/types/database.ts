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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      api_rate_limit_log: {
        Row: {
          blocked: boolean | null
          created_at: string | null
          endpoint: string
          id: string
          ip_address: string | null
          request_count: number | null
          user_id: string | null
          window_start: string | null
        }
        Insert: {
          blocked?: boolean | null
          created_at?: string | null
          endpoint: string
          id?: string
          ip_address?: string | null
          request_count?: number | null
          user_id?: string | null
          window_start?: string | null
        }
        Update: {
          blocked?: boolean | null
          created_at?: string | null
          endpoint?: string
          id?: string
          ip_address?: string | null
          request_count?: number | null
          user_id?: string | null
          window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_rate_limit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_members: {
        Row: {
          challenge_id: string
          current_streak: number | null
          fraud_status: string | null
          id: string
          joined_at: string | null
          longest_streak: number | null
          role: string | null
          sessions_completed: number | null
          total_penalties: number | null
          total_penalties_paid: number | null
          user_id: string
        }
        Insert: {
          challenge_id: string
          current_streak?: number | null
          fraud_status?: string | null
          id?: string
          joined_at?: string | null
          longest_streak?: number | null
          role?: string | null
          sessions_completed?: number | null
          total_penalties?: number | null
          total_penalties_paid?: number | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          current_streak?: number | null
          fraud_status?: string | null
          id?: string
          joined_at?: string | null
          longest_streak?: number | null
          role?: string | null
          sessions_completed?: number | null
          total_penalties?: number | null
          total_penalties_paid?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_members_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          duration_type: string
          ends_at: string | null
          geofence_buffer_m: number | null
          geofence_name: string | null
          geofence_polygon: Json | null
          geofence_radius_m: number | null
          id: string
          invite_code: string
          invite_link: string | null
          is_public: boolean | null
          manual_override_votes: number | null
          max_members: number | null
          min_session_minutes: number
          name: string
          proof_duration_sec: number | null
          proof_type: string | null
          reckoning_day: number | null
          reckoning_enabled: boolean | null
          reckoning_hour: number | null
          sessions_per_week: number
          stake_amount_cents: number | null
          stake_description: string | null
          stake_type: string
          starts_at: string | null
          status: string | null
          strict_mode: boolean | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_type?: string
          ends_at?: string | null
          geofence_buffer_m?: number | null
          geofence_name?: string | null
          geofence_polygon?: Json | null
          geofence_radius_m?: number | null
          id?: string
          invite_code?: string
          invite_link?: string | null
          is_public?: boolean | null
          manual_override_votes?: number | null
          max_members?: number | null
          min_session_minutes?: number
          name: string
          proof_duration_sec?: number | null
          proof_type?: string | null
          reckoning_day?: number | null
          reckoning_enabled?: boolean | null
          reckoning_hour?: number | null
          sessions_per_week?: number
          stake_amount_cents?: number | null
          stake_description?: string | null
          stake_type?: string
          starts_at?: string | null
          status?: string | null
          strict_mode?: boolean | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_type?: string
          ends_at?: string | null
          geofence_buffer_m?: number | null
          geofence_name?: string | null
          geofence_polygon?: Json | null
          geofence_radius_m?: number | null
          id?: string
          invite_code?: string
          invite_link?: string | null
          is_public?: boolean | null
          manual_override_votes?: number | null
          max_members?: number | null
          min_session_minutes?: number
          name?: string
          proof_duration_sec?: number | null
          proof_type?: string | null
          reckoning_day?: number | null
          reckoning_enabled?: boolean | null
          reckoning_hour?: number | null
          sessions_per_week?: number
          stake_amount_cents?: number | null
          stake_description?: string | null
          stake_type?: string
          starts_at?: string | null
          status?: string | null
          strict_mode?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "challenges_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      geofence_sessions: {
        Row: {
          camera_session_token: string
          challenge_id: string
          created_at: string | null
          duration_minutes: number | null
          entered_at: string | null
          entry_lat: number | null
          entry_lng: number | null
          exit_lat: number | null
          exit_lng: number | null
          exited_at: string | null
          id: string
          last_ping_at: string | null
          ping_count: number | null
          session_date: string
          session_token: string
          status: string | null
          user_id: string
        }
        Insert: {
          camera_session_token: string
          challenge_id: string
          created_at?: string | null
          duration_minutes?: number | null
          entered_at?: string | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          exited_at?: string | null
          id?: string
          last_ping_at?: string | null
          ping_count?: number | null
          session_date?: string
          session_token: string
          status?: string | null
          user_id: string
        }
        Update: {
          camera_session_token?: string
          challenge_id?: string
          created_at?: string | null
          duration_minutes?: number | null
          entered_at?: string | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          exited_at?: string | null
          id?: string
          last_ping_at?: string | null
          ping_count?: number | null
          session_date?: string
          session_token?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "geofence_sessions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "geofence_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      override_votes: {
        Row: {
          challenge_id: string
          created_at: string | null
          id: string
          proof_id: string
          reason: string | null
          vote: string
          voter_id: string
        }
        Insert: {
          challenge_id: string
          created_at?: string | null
          id?: string
          proof_id: string
          reason?: string | null
          vote: string
          voter_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string | null
          id?: string
          proof_id?: string
          reason?: string | null
          vote?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "override_votes_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "override_votes_proof_id_fkey"
            columns: ["proof_id"]
            isOneToOne: false
            referencedRelation: "proof_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "override_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string | null
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "pack_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pack_messages: {
        Row: {
          challenge_id: string
          content: string | null
          created_at: string | null
          id: string
          is_system_message: boolean | null
          media_type: string | null
          media_url: string | null
          message_type: string
          metadata: Json
          reactions: Json | null
          reply_to_id: string | null
          system_event_type: string | null
          user_id: string
        }
        Insert: {
          challenge_id: string
          content?: string | null
          created_at?: string | null
          id?: string
          is_system_message?: boolean | null
          media_type?: string | null
          media_url?: string | null
          message_type?: string
          metadata?: Json
          reactions?: Json | null
          reply_to_id?: string | null
          system_event_type?: string | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          content?: string | null
          created_at?: string | null
          id?: string
          is_system_message?: boolean | null
          media_type?: string | null
          media_url?: string | null
          message_type?: string
          metadata?: Json
          reactions?: Json | null
          reply_to_id?: string | null
          system_event_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pack_messages_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pack_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "pack_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pack_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pack_vault: {
        Row: {
          asset_type: string
          caption: string | null
          challenge_id: string
          created_at: string | null
          id: string
          is_pinned: boolean
          media_thumbnail_url: string | null
          media_type: string | null
          media_url: string
          metadata: Json
          proof_id: string | null
          reactions: Json | null
          title: string | null
          user_id: string
        }
        Insert: {
          asset_type?: string
          caption?: string | null
          challenge_id: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean
          media_thumbnail_url?: string | null
          media_type?: string | null
          media_url: string
          metadata?: Json
          proof_id?: string | null
          reactions?: Json | null
          title?: string | null
          user_id: string
        }
        Update: {
          asset_type?: string
          caption?: string | null
          challenge_id?: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean
          media_thumbnail_url?: string | null
          media_type?: string | null
          media_url?: string
          metadata?: Json
          proof_id?: string | null
          reactions?: Json | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pack_vault_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pack_vault_proof_id_fkey"
            columns: ["proof_id"]
            isOneToOne: false
            referencedRelation: "proof_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pack_vault_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      penalties: {
        Row: {
          amount_cents: number | null
          buyback_payment_id: string | null
          challenge_id: string
          created_at: string | null
          fulfilled_at: string | null
          id: string
          member_id: string | null
          penalty_description: string | null
          penalty_type: string
          resolution_payload: Json
          resolution_submitted_at: string | null
          resolution_type: string | null
          resolved_by: string | null
          review_notes: string | null
          sessions_completed: number
          sessions_missed: number
          sessions_required: number
          status: string | null
          user_id: string
          week_number: number
          week_start: string
          xp_deducted: number | null
        }
        Insert: {
          amount_cents?: number | null
          buyback_payment_id?: string | null
          challenge_id: string
          created_at?: string | null
          fulfilled_at?: string | null
          id?: string
          member_id?: string | null
          penalty_description?: string | null
          penalty_type: string
          resolution_payload?: Json
          resolution_submitted_at?: string | null
          resolution_type?: string | null
          resolved_by?: string | null
          review_notes?: string | null
          sessions_completed?: number
          sessions_missed?: number
          sessions_required: number
          status?: string | null
          user_id: string
          week_number: number
          week_start: string
          xp_deducted?: number | null
        }
        Update: {
          amount_cents?: number | null
          buyback_payment_id?: string | null
          challenge_id?: string
          created_at?: string | null
          fulfilled_at?: string | null
          id?: string
          member_id?: string | null
          penalty_description?: string | null
          penalty_type?: string
          resolution_payload?: Json
          resolution_submitted_at?: string | null
          resolution_type?: string | null
          resolved_by?: string | null
          review_notes?: string | null
          sessions_completed?: number
          sessions_missed?: number
          sessions_required?: number
          status?: string | null
          user_id?: string
          week_number?: number
          week_start?: string
          xp_deducted?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "penalties_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penalties_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "challenge_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penalties_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "penalties_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      proof_submissions: {
        Row: {
          caption: string | null
          challenge_id: string
          client_timestamp: string | null
          created_at: string | null
          device_id: string | null
          geofence_distance_m: number | null
          gps_accuracy_m: number | null
          gps_altitude_m: number | null
          gps_bearing_deg: number | null
          gps_lat: number | null
          gps_lng: number | null
          gps_location_name: string | null
          gps_speed_mps: number | null
          gps_timestamp: string | null
          gyro_data: Json | null
          id: string
          is_inside_geofence: boolean | null
          media_duration_sec: number | null
          media_size_bytes: number | null
          media_thumbnail_url: string | null
          media_type: string | null
          media_url: string | null
          member_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          session_date: string
          session_token: string
          status: string | null
          upload_duration_ms: number | null
          user_id: string
          watermark_text: string | null
          xp_awarded: number | null
        }
        Insert: {
          caption?: string | null
          challenge_id: string
          client_timestamp?: string | null
          created_at?: string | null
          device_id?: string | null
          geofence_distance_m?: number | null
          gps_accuracy_m?: number | null
          gps_altitude_m?: number | null
          gps_bearing_deg?: number | null
          gps_lat?: number | null
          gps_lng?: number | null
          gps_location_name?: string | null
          gps_speed_mps?: number | null
          gps_timestamp?: string | null
          gyro_data?: Json | null
          id?: string
          is_inside_geofence?: boolean | null
          media_duration_sec?: number | null
          media_size_bytes?: number | null
          media_thumbnail_url?: string | null
          media_type?: string | null
          media_url?: string | null
          member_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          session_date?: string
          session_token: string
          status?: string | null
          upload_duration_ms?: number | null
          user_id: string
          watermark_text?: string | null
          xp_awarded?: number | null
        }
        Update: {
          caption?: string | null
          challenge_id?: string
          client_timestamp?: string | null
          created_at?: string | null
          device_id?: string | null
          geofence_distance_m?: number | null
          gps_accuracy_m?: number | null
          gps_altitude_m?: number | null
          gps_bearing_deg?: number | null
          gps_lat?: number | null
          gps_lng?: number | null
          gps_location_name?: string | null
          gps_speed_mps?: number | null
          gps_timestamp?: string | null
          gyro_data?: Json | null
          id?: string
          is_inside_geofence?: boolean | null
          media_duration_sec?: number | null
          media_size_bytes?: number | null
          media_thumbnail_url?: string | null
          media_type?: string | null
          media_url?: string | null
          member_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          session_date?: string
          session_token?: string
          status?: string | null
          upload_duration_ms?: number | null
          user_id?: string
          watermark_text?: string | null
          xp_awarded?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "proof_submissions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_submissions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "challenge_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      push_notification_log: {
        Row: {
          body: string
          challenge_id: string | null
          data: Json | null
          event_type: string
          id: string
          push_token: string | null
          sent_at: string | null
          status: string | null
          title: string
          user_id: string
        }
        Insert: {
          body: string
          challenge_id?: string | null
          data?: Json | null
          event_type: string
          id?: string
          push_token?: string | null
          sent_at?: string | null
          status?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          challenge_id?: string | null
          data?: Json | null
          event_type?: string
          id?: string
          push_token?: string | null
          sent_at?: string | null
          status?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_notification_log_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_notification_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ranks: {
        Row: {
          fraud_count: number | null
          id: string
          period: string
          rank: number
          snapshot_at: string | null
          tier: string
          user_id: string
          xp: number
        }
        Insert: {
          fraud_count?: number | null
          id?: string
          period: string
          rank: number
          snapshot_at?: string | null
          tier: string
          user_id: string
          xp: number
        }
        Update: {
          fraud_count?: number | null
          id?: string
          period?: string
          rank?: number
          snapshot_at?: string | null
          tier?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "ranks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sunday_reckoning_queue: {
        Row: {
          challenge_id: string
          created_at: string
          id: string
          member_id: string
          penalty_id: string | null
          processed_at: string | null
          reckoning_at: string
          sessions_completed: number
          sessions_missed: number
          sessions_required: number
          status: string
          user_id: string
          warned_at: string | null
          warning_at: string
          week_number: number
          week_start: string
        }
        Insert: {
          challenge_id: string
          created_at?: string
          id?: string
          member_id: string
          penalty_id?: string | null
          processed_at?: string | null
          reckoning_at: string
          sessions_completed?: number
          sessions_missed?: number
          sessions_required: number
          status?: string
          user_id: string
          warned_at?: string | null
          warning_at: string
          week_number: number
          week_start: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          id?: string
          member_id?: string
          penalty_id?: string | null
          processed_at?: string | null
          reckoning_at?: string
          sessions_completed?: number
          sessions_missed?: number
          sessions_required?: number
          status?: string
          user_id?: string
          warned_at?: string | null
          warning_at?: string
          week_number?: number
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "sunday_reckoning_queue_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sunday_reckoning_queue_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "challenge_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sunday_reckoning_queue_penalty_id_fkey"
            columns: ["penalty_id"]
            isOneToOne: false
            referencedRelation: "penalties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sunday_reckoning_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_xp_log: {
        Row: {
          challenge_id: string | null
          created_at: string | null
          event_type: string
          id: string
          idempotency_key: string | null
          level_after: number | null
          level_before: number | null
          metadata: Json | null
          score_after: number
          score_before: number
          score_delta: number
          user_id: string
          xp_after: number
          xp_before: number
          xp_delta: number
        }
        Insert: {
          challenge_id?: string | null
          created_at?: string | null
          event_type: string
          id?: string
          idempotency_key?: string | null
          level_after?: number | null
          level_before?: number | null
          metadata?: Json | null
          score_after?: number
          score_before?: number
          score_delta?: number
          user_id: string
          xp_after: number
          xp_before: number
          xp_delta: number
        }
        Update: {
          challenge_id?: string | null
          created_at?: string | null
          event_type?: string
          id?: string
          idempotency_key?: string | null
          level_after?: number | null
          level_before?: number | null
          metadata?: Json | null
          score_after?: number
          score_before?: number
          score_delta?: number
          user_id?: string
          xp_after?: number
          xp_before?: number
          xp_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_xp_log_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_xp_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          device_fingerprint: string | null
          display_name: string
          email: string
          fraud_score: number | null
          global_rank: number | null
          id: string
          level: number | null
          nickname: string | null
          notification_prefs: Json | null
          onboarding_completed_at: string | null
          onboarding_version: number | null
          push_token: string | null
          tier: string | null
          title: string | null
          total_challenges: number | null
          total_earned_cents: number | null
          total_frauds: number | null
          total_scoops_paid: number | null
          total_sessions: number | null
          updated_at: string | null
          username: string
          xp: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          device_fingerprint?: string | null
          display_name: string
          email: string
          fraud_score?: number | null
          global_rank?: number | null
          id?: string
          level?: number | null
          nickname?: string | null
          notification_prefs?: Json | null
          onboarding_completed_at?: string | null
          onboarding_version?: number | null
          push_token?: string | null
          tier?: string | null
          title?: string | null
          total_challenges?: number | null
          total_earned_cents?: number | null
          total_frauds?: number | null
          total_scoops_paid?: number | null
          total_sessions?: number | null
          updated_at?: string | null
          username: string
          xp?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          device_fingerprint?: string | null
          display_name?: string
          email?: string
          fraud_score?: number | null
          global_rank?: number | null
          id?: string
          level?: number | null
          nickname?: string | null
          notification_prefs?: Json | null
          onboarding_completed_at?: string | null
          onboarding_version?: number | null
          push_token?: string | null
          tier?: string | null
          title?: string | null
          total_challenges?: number | null
          total_earned_cents?: number | null
          total_frauds?: number | null
          total_scoops_paid?: number | null
          total_sessions?: number | null
          updated_at?: string | null
          username?: string
          xp?: number | null
        }
        Relationships: []
      }
      wrapped_stats: {
        Row: {
          best_streak: number | null
          challenges_joined: number | null
          generated_at: string | null
          id: string
          most_active_month: number | null
          og_fraud: boolean | null
          pack_count: number | null
          top_challenge_id: string | null
          top_challenge_streak: number | null
          total_frauds: number | null
          total_penalties: number | null
          total_sessions: number | null
          total_xp_earned: number | null
          user_id: string
          year: number
        }
        Insert: {
          best_streak?: number | null
          challenges_joined?: number | null
          generated_at?: string | null
          id?: string
          most_active_month?: number | null
          og_fraud?: boolean | null
          pack_count?: number | null
          top_challenge_id?: string | null
          top_challenge_streak?: number | null
          total_frauds?: number | null
          total_penalties?: number | null
          total_sessions?: number | null
          total_xp_earned?: number | null
          user_id: string
          year?: number
        }
        Update: {
          best_streak?: number | null
          challenges_joined?: number | null
          generated_at?: string | null
          id?: string
          most_active_month?: number | null
          og_fraud?: boolean | null
          pack_count?: number | null
          top_challenge_id?: string | null
          top_challenge_streak?: number | null
          total_frauds?: number | null
          total_penalties?: number | null
          total_sessions?: number | null
          total_xp_earned?: number | null
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "wrapped_stats_top_challenge_id_fkey"
            columns: ["top_challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wrapped_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_progression_event: {
        Args: {
          p_challenge_id?: string | null
          p_event_type: string
          p_metadata?: Json
          p_source_id?: string | null
          p_source_type?: string | null
          p_user_id: string
        }
        Returns: {
          challenge_id: string | null
          deduped: boolean
          event_type: string
          fraud_score_after: number
          fraud_score_before: number
          idempotency_key: string | null
          level_after: number | null
          level_before: number | null
          score_delta: number
          tier_after: string
          title_after: string
          user_id: string
          xp_after: number
          xp_before: number
          xp_delta: number
        }[]
      }
      join_challenge_invite: {
        Args: {
          invite_code_input: string
        }
        Returns: {
          challenge_id: string
          joined: boolean
          already_member: boolean
          invite_code: string
        }[]
      }
      preview_challenge_invite: {
        Args: {
          invite_code_input: string
        }
        Returns: {
          challenge_id: string
          name: string
          description: string | null
          geofence_name: string | null
          sessions_per_week: number
          min_session_minutes: number
          duration_type: string
          strict_mode: boolean | null
          member_count: number
          invite_code: string
        }[]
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
    Enums: {},
  },
} as const
