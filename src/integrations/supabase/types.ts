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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          faculty_id: string | null
          id: string
          subject: string | null
          target_id: string | null
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          faculty_id?: string | null
          id?: string
          subject?: string | null
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          faculty_id?: string | null
          id?: string
          subject?: string | null
          target_id?: string | null
          target_table?: string
        }
        Relationships: []
      }
      admin_digest_sends: {
        Row: {
          counts: NonNullable<Json>
          sent_at: string
          sent_on: string
        }
        ComputedFields: never
        Insert: {
          counts?: NonNullable<Json>
          sent_at?: string
          sent_on: string
        }
        Update: {
          counts?: NonNullable<Json>
          sent_at?: string
          sent_on?: string
        }
        Relationships: []
      }
      admin_email_queue: {
        Row: {
          body_text: string
          created_at: string
          digest_day: string | null
          id: string
          subject: string
          template: string
        }
        ComputedFields: never
        Insert: {
          body_text?: string
          created_at?: string
          digest_day?: string | null
          id?: string
          subject: string
          template: string
        }
        Update: {
          body_text?: string
          created_at?: string
          digest_day?: string | null
          id?: string
          subject?: string
          template?: string
        }
        Relationships: []
      }
      admin_weekly_report_sends: {
        Row: {
          report: NonNullable<Json>
          sent_at: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          report?: NonNullable<Json>
          sent_at?: string
          week_of: string
        }
        Update: {
          report?: NonNullable<Json>
          sent_at?: string
          week_of?: string
        }
        Relationships: []
      }
      ai_chat_anon_usage: {
        Row: {
          day: string
          ip_hash: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          day?: string
          ip_hash: string
          uses?: number
        }
        Update: {
          day?: string
          ip_hash?: string
          uses?: number
        }
        Relationships: []
      }
      ai_chat_daily_usage: {
        Row: {
          day: string
          questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          questions?: number
          user_id: string
        }
        Update: {
          day?: string
          questions?: number
          user_id?: string
        }
        Relationships: []
      }
      ai_class_content: {
        Row: {
          class_number: number
          course_id: string
          created_at: string | null
          description: string
          handout_content: string
          id: string
          resources: Json | null
          summary: string
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          class_number: number
          course_id: string
          created_at?: string | null
          description: string
          handout_content: string
          id?: string
          resources?: Json | null
          summary: string
          title: string
          updated_at?: string | null
        }
        Update: {
          class_number?: number
          course_id?: string
          created_at?: string | null
          description?: string
          handout_content?: string
          id?: string
          resources?: Json | null
          summary?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_class_content_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      ambassador_installs: {
        Row: {
          active_4_of_7: number
          app: string
          code: string
          installs: number
          kept_3_days: number
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          active_4_of_7?: number
          app?: string
          code: string
          installs?: number
          kept_3_days?: number
          updated_at?: string
          week_start: string
        }
        Update: {
          active_4_of_7?: number
          app?: string
          code?: string
          installs?: number
          kept_3_days?: number
          updated_at?: string
          week_start?: string
        }
        Relationships: []
      }
      app_activity_days: {
        Row: {
          created_at: string
          day: string
          kinds: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          kinds?: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          day?: string
          kinds?: string[]
          user_id?: string
        }
        Relationships: []
      }
      app_api_tokens: {
        Row: {
          created_at: string
          desks: string[]
          expires_at: string
          name: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desks: string[]
          expires_at: string
          name: string
          token_hash: string
        }
        Update: {
          created_at?: string
          desks?: string[]
          expires_at?: string
          name?: string
          token_hash?: string
        }
        Relationships: []
      }
      app_backup_runs: {
        Row: {
          finished_at: string | null
          id: number
          nonce: string
          started_at: string
          summary: Json | null
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: number
          nonce: string
          started_at?: string
          summary?: Json | null
        }
        Update: {
          finished_at?: string | null
          id?: number
          nonce?: string
          started_at?: string
          summary?: Json | null
        }
        Relationships: []
      }
      app_blocked_words: {
        Row: {
          created_at: string
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          word: string
        }
        Update: {
          created_at?: string
          word?: string
        }
        Relationships: []
      }
      app_conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          muted: boolean
          notify: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          notify?: string | null
          role?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          muted?: boolean
          notify?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "app_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_conversations: {
        Row: {
          archived_at: string | null
          audience: string
          auto_join: boolean
          claim_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          desk: string | null
          emoji: string | null
          id: string
          is_private: boolean
          kind: string
          last_message_at: string | null
          last_message_preview: string | null
          merged_into: string | null
          owner_user_id: string | null
          slack_channel_id: string | null
          slug: string | null
          staff_only_posting: boolean
          title: string | null
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          audience?: string
          auto_join?: boolean
          claim_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          desk?: string | null
          emoji?: string | null
          id?: string
          is_private?: boolean
          kind: string
          last_message_at?: string | null
          last_message_preview?: string | null
          merged_into?: string | null
          owner_user_id?: string | null
          slack_channel_id?: string | null
          slug?: string | null
          staff_only_posting?: boolean
          title?: string | null
          topic?: string | null
        }
        Update: {
          archived_at?: string | null
          audience?: string
          auto_join?: boolean
          claim_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          desk?: string | null
          emoji?: string | null
          id?: string
          is_private?: boolean
          kind?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          merged_into?: string | null
          owner_user_id?: string | null
          slack_channel_id?: string | null
          slug?: string | null
          staff_only_posting?: boolean
          title?: string | null
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_conversations_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "task_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_conversations_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "app_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_data_consent: {
        Row: {
          ai_research: boolean
          decided_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_research: boolean
          decided_at?: string
          user_id: string
        }
        Update: {
          ai_research?: boolean
          decided_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_device_tokens: {
        Row: {
          created_at: string
          last_seen_at: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_seen_at?: string
          platform: string
          token: string
          user_id?: string
        }
        Update: {
          created_at?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      app_id_signin_attempts: {
        Row: {
          at: string
          id: number
          key: string
          ok: boolean
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          key: string
          ok?: boolean
        }
        Update: {
          at?: string
          id?: number
          key?: string
          ok?: boolean
        }
        Relationships: []
      }
      app_join_feed: {
        Row: {
          at: string
          event: string
          message_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          event: string
          message_id?: string | null
          user_id: string
        }
        Update: {
          at?: string
          event?: string
          message_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_join_feed_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_join_feed_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      app_message_reports: {
        Row: {
          created_at: string
          handled_at: string | null
          handled_by: string | null
          id: string
          message_id: string
          reason: string
          reporter_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message_id: string
          reason: string
          reporter_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message_id?: string
          reason?: string
          reporter_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_message_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      app_messages: {
        Row: {
          also_in_channel: boolean
          attachments: NonNullable<Json>
          author_label: string | null
          body: string
          body_auto: boolean
          conversation_id: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          hidden_at: string | null
          hidden_by: string | null
          hidden_reason: string | null
          id: string
          last_reply_at: string | null
          mention_all: boolean
          mentions: string[]
          moved_from: string | null
          pinned_at: string | null
          pinned_by: string | null
          reply_count: number
          reply_to: string | null
          sender_id: string | null
          slack_reactions: NonNullable<Json>
          slack_user_id: string | null
          source: string
          source_ref: string | null
          thread_root: string | null
        }
        ComputedFields: never
        Insert: {
          also_in_channel?: boolean
          attachments?: NonNullable<Json>
          author_label?: string | null
          body: string
          body_auto?: boolean
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          hidden_at?: string | null
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          last_reply_at?: string | null
          mention_all?: boolean
          mentions?: string[]
          moved_from?: string | null
          pinned_at?: string | null
          pinned_by?: string | null
          reply_count?: number
          reply_to?: string | null
          sender_id?: string | null
          slack_reactions?: NonNullable<Json>
          slack_user_id?: string | null
          source?: string
          source_ref?: string | null
          thread_root?: string | null
        }
        Update: {
          also_in_channel?: boolean
          attachments?: NonNullable<Json>
          author_label?: string | null
          body?: string
          body_auto?: boolean
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          hidden_at?: string | null
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          last_reply_at?: string | null
          mention_all?: boolean
          mentions?: string[]
          moved_from?: string | null
          pinned_at?: string | null
          pinned_by?: string | null
          reply_count?: number
          reply_to?: string | null
          sender_id?: string | null
          slack_reactions?: NonNullable<Json>
          slack_user_id?: string | null
          source?: string
          source_ref?: string | null
          thread_root?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "app_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_messages_thread_root_fkey"
            columns: ["thread_root"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      app_money_settings: {
        Row: {
          key: string
          updated_at: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: number | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: number | null
        }
        Relationships: []
      }
      app_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          pushed_at: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          pushed_at?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          pushed_at?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      app_notify_prefs: {
        Row: {
          level: string
          muted: string[]
          quiet_from: number | null
          quiet_to: number | null
          updated_at: string
          user_id: string
          utc_offset_min: number
        }
        ComputedFields: never
        Insert: {
          level?: string
          muted?: string[]
          quiet_from?: number | null
          quiet_to?: number | null
          updated_at?: string
          user_id: string
          utc_offset_min?: number
        }
        Update: {
          level?: string
          muted?: string[]
          quiet_from?: number | null
          quiet_to?: number | null
          updated_at?: string
          user_id?: string
          utc_offset_min?: number
        }
        Relationships: []
      }
      app_order_reviews: {
        Row: {
          brief_id: string
          comment: string | null
          created_at: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brief_id: string
          comment?: string | null
          created_at?: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          brief_id?: string
          comment?: string | null
          created_at?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_order_reviews_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: true
            referencedRelation: "business_briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      app_push_outbox: {
        Row: {
          body: string | null
          claimed_at: string | null
          created_at: string
          done_at: string | null
          failed_count: number | null
          id: number
          link: string | null
          nonce: string
          notification_id: string | null
          sent_count: number | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          done_at?: string | null
          failed_count?: number | null
          id?: number
          link?: string | null
          nonce: string
          notification_id?: string | null
          sent_count?: number | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          claimed_at?: string | null
          created_at?: string
          done_at?: string | null
          failed_count?: number | null
          id?: number
          link?: string | null
          nonce?: string
          notification_id?: string | null
          sent_count?: number | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_push_outbox_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "app_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      app_reward_settings: {
        Row: {
          active: boolean
          amount_ngn: number | null
          amount_usd: number | null
          label: string
          reward_type: string
          sort: number
          trigger_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount_ngn?: number | null
          amount_usd?: number | null
          label: string
          reward_type: string
          sort?: number
          trigger_text?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount_ngn?: number | null
          amount_usd?: number | null
          label?: string
          reward_type?: string
          sort?: number
          trigger_text?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_rules_accepted: {
        Row: {
          accepted_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          user_id?: string
          version?: number
        }
        Update: {
          accepted_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      app_saved_messages: {
        Row: {
          created_at: string
          message_id: string
          remind_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          message_id: string
          remind_at?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          message_id?: string
          remind_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_saved_messages_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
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
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      app_slack_channel_members: {
        Row: {
          slack_channel_id: string
          slack_user_id: string
        }
        ComputedFields: never
        Insert: {
          slack_channel_id: string
          slack_user_id: string
        }
        Update: {
          slack_channel_id?: string
          slack_user_id?: string
        }
        Relationships: []
      }
      app_slack_mirror: {
        Row: {
          backfill_cursor: string | null
          backfill_done: boolean
          channel_id: string
          checked_at: string | null
          copied: number
          kind: string
          last_ts: string | null
          name: string | null
          note: string | null
          pins_checked_at: string | null
          seeded: boolean
          slack_user_id: string | null
          threads_pending: string[]
        }
        ComputedFields: never
        Insert: {
          backfill_cursor?: string | null
          backfill_done?: boolean
          channel_id: string
          checked_at?: string | null
          copied?: number
          kind: string
          last_ts?: string | null
          name?: string | null
          note?: string | null
          pins_checked_at?: string | null
          seeded?: boolean
          slack_user_id?: string | null
          threads_pending?: string[]
        }
        Update: {
          backfill_cursor?: string | null
          backfill_done?: boolean
          channel_id?: string
          checked_at?: string | null
          copied?: number
          kind?: string
          last_ts?: string | null
          name?: string | null
          note?: string | null
          pins_checked_at?: string | null
          seeded?: boolean
          slack_user_id?: string | null
          threads_pending?: string[]
        }
        Relationships: []
      }
      app_slack_mirror_skip: {
        Row: {
          created_at: string
          note: string | null
          slack_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          slack_user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          slack_user_id?: string
        }
        Relationships: []
      }
      app_slack_people: {
        Row: {
          avatar_url: string | null
          deleted: boolean
          email: string | null
          is_admin: boolean
          is_bot: boolean
          name: string
          real_name: string | null
          slack_user_id: string
          title: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          deleted?: boolean
          email?: string | null
          is_admin?: boolean
          is_bot?: boolean
          name?: string
          real_name?: string | null
          slack_user_id: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          deleted?: boolean
          email?: string | null
          is_admin?: boolean
          is_bot?: boolean
          name?: string
          real_name?: string | null
          slack_user_id?: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      app_staff_desks: {
        Row: {
          created_at: string
          desk: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desk: string
          user_id: string
        }
        Update: {
          created_at?: string
          desk?: string
          user_id?: string
        }
        Relationships: []
      }
      app_streak_freezes: {
        Row: {
          available: number
          updated_at: string
          used_days: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available?: number
          updated_at?: string
          used_days?: string[]
          user_id: string
        }
        Update: {
          available?: number
          updated_at?: string
          used_days?: string[]
          user_id?: string
        }
        Relationships: []
      }
      app_thread_reads: {
        Row: {
          read_at: string
          root_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          read_at?: string
          root_id: string
          user_id: string
        }
        Update: {
          read_at?: string
          root_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_thread_reads_root_id_fkey"
            columns: ["root_id"]
            isOneToOne: false
            referencedRelation: "app_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_thread_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_bans: {
        Row: {
          banned_by: string | null
          created_at: string
          reason: string | null
          until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          created_at?: string
          reason?: string | null
          until?: string | null
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          reason?: string | null
          until?: string | null
          user_id?: string
        }
        Relationships: []
      }
      app_user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id?: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      app_user_status: {
        Row: {
          away: boolean
          clear_at: string | null
          dnd_until: string | null
          emoji: string | null
          last_seen_at: string | null
          text: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          away?: boolean
          clear_at?: string | null
          dnd_until?: string | null
          emoji?: string | null
          last_seen_at?: string | null
          text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          away?: boolean
          clear_at?: string | null
          dnd_until?: string | null
          emoji?: string | null
          last_seen_at?: string | null
          text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_work_api_audit: {
        Row: {
          created_at: string
          detail: NonNullable<Json>
          endpoint: string
          id: number
          key_id: string | null
          method: string
          status: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: NonNullable<Json>
          endpoint: string
          id?: number
          key_id?: string | null
          method: string
          status: number
        }
        Update: {
          created_at?: string
          detail?: NonNullable<Json>
          endpoint?: string
          id?: number
          key_id?: string | null
          method?: string
          status?: number
        }
        Relationships: [
          {
            foreignKeyName: "app_work_api_audit_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "app_work_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      app_work_api_keys: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          key_hash: string
          key_hint: string
          label: string
          last_used_at: string | null
          revoked_at: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash: string
          key_hint: string
          label: string
          last_used_at?: string | null
          revoked_at?: string | null
          sender_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash?: string
          key_hint?: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
          sender_id?: string | null
        }
        Relationships: []
      }
      app_work_names: {
        Row: {
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_work_roles: {
        Row: {
          business_role: string | null
          roles: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_role?: string | null
          roles?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          business_role?: string | null
          roles?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      applications_digest_sends: {
        Row: {
          covered_from: string
          covered_until: string
          id: string
          sent_at: string
          total: number
        }
        ComputedFields: never
        Insert: {
          covered_from: string
          covered_until: string
          id?: string
          sent_at?: string
          total?: number
        }
        Update: {
          covered_from?: string
          covered_until?: string
          id?: string
          sent_at?: string
          total?: number
        }
        Relationships: []
      }
      balance_reminders: {
        Row: {
          created_at: string
          due_soon_sent_at: string | null
          due_tomorrow_sent_at: string | null
          enrollment_id: string
          overdue_sent_at: string | null
          pay_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_soon_sent_at?: string | null
          due_tomorrow_sent_at?: string | null
          enrollment_id: string
          overdue_sent_at?: string | null
          pay_token?: string
        }
        Update: {
          created_at?: string
          due_soon_sent_at?: string | null
          due_tomorrow_sent_at?: string | null
          enrollment_id?: string
          overdue_sent_at?: string | null
          pay_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_reminders_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_post_likes: {
        Row: {
          created_at: string
          id: string
          post_slug: string
          user_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_slug: string
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_slug?: string
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author: string
          category: string
          content: string
          created_at: string
          description: string
          id: string
          image_prompt: string | null
          is_published: boolean
          published_at: string
          read_time: string
          slug: string
          source: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          category: string
          content: string
          created_at?: string
          description: string
          id?: string
          image_prompt?: string | null
          is_published?: boolean
          published_at?: string
          read_time?: string
          slug: string
          source?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          content?: string
          created_at?: string
          description?: string
          id?: string
          image_prompt?: string | null
          is_published?: boolean
          published_at?: string
          read_time?: string
          slug?: string
          source?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_briefs: {
        Row: {
          budget_text: string | null
          city: string | null
          company: string
          contact_name: string
          country: string
          created_at: string
          description: string
          email: string | null
          engagement: string
          followup_count: number
          id: string
          last_followup_at: string | null
          notify_token: string | null
          paid_at: string | null
          pay_link_url: string | null
          pay_tx_ref: string | null
          payment_reference: string | null
          phone: string
          project_title: string
          quote_amount: number | null
          quote_note: string | null
          quote_sent_at: string | null
          selection_process: string
          skills_needed: string[]
          status: string
          timeline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_text?: string | null
          city?: string | null
          company: string
          contact_name: string
          country?: string
          created_at?: string
          description: string
          email?: string | null
          engagement?: string
          followup_count?: number
          id?: string
          last_followup_at?: string | null
          notify_token?: string | null
          paid_at?: string | null
          pay_link_url?: string | null
          pay_tx_ref?: string | null
          payment_reference?: string | null
          phone: string
          project_title: string
          quote_amount?: number | null
          quote_note?: string | null
          quote_sent_at?: string | null
          selection_process?: string
          skills_needed?: string[]
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Update: {
          budget_text?: string | null
          city?: string | null
          company?: string
          contact_name?: string
          country?: string
          created_at?: string
          description?: string
          email?: string | null
          engagement?: string
          followup_count?: number
          id?: string
          last_followup_at?: string | null
          notify_token?: string | null
          paid_at?: string | null
          pay_link_url?: string | null
          pay_tx_ref?: string | null
          payment_reference?: string | null
          phone?: string
          project_title?: string
          quote_amount?: number | null
          quote_note?: string | null
          quote_sent_at?: string | null
          selection_process?: string
          skills_needed?: string[]
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          brief_id: string | null
          city: string | null
          claim_token: string
          claimed_at: string | null
          contact_channels: string[]
          contact_name: string | null
          country: string
          created_at: string
          email: string | null
          id: string
          name: string
          needs: string[]
          notes: string | null
          offers: string | null
          phone: string
          phone_key: string
          problems: string | null
          referred_by: string | null
          referred_by_text: string | null
          sector: string | null
          sells: string | null
          source: string
          stage: string
          state: string | null
          updated_at: string
          user_id: string | null
          verified_at: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          brief_id?: string | null
          city?: string | null
          claim_token?: string
          claimed_at?: string | null
          contact_channels?: string[]
          contact_name?: string | null
          country?: string
          created_at?: string
          email?: string | null
          id?: string
          name: string
          needs?: string[]
          notes?: string | null
          offers?: string | null
          phone: string
          phone_key: string
          problems?: string | null
          referred_by?: string | null
          referred_by_text?: string | null
          sector?: string | null
          sells?: string | null
          source?: string
          stage?: string
          state?: string | null
          updated_at?: string
          user_id?: string | null
          verified_at?: string | null
          website?: string | null
        }
        Update: {
          brief_id?: string | null
          city?: string | null
          claim_token?: string
          claimed_at?: string | null
          contact_channels?: string[]
          contact_name?: string | null
          country?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          needs?: string[]
          notes?: string | null
          offers?: string | null
          phone?: string
          phone_key?: string
          problems?: string | null
          referred_by?: string | null
          referred_by_text?: string | null
          sector?: string | null
          sells?: string | null
          source?: string
          stage?: string
          state?: string | null
          updated_at?: string
          user_id?: string | null
          verified_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "business_briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "businesses_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          auto_issued: boolean
          certificate_number: string
          certificate_type: string
          course_id: string | null
          course_name: string
          created_at: string | null
          date_issued: string | null
          faculty_id: string
          id: string
          issued_at: string | null
          issued_by: string
          issued_email_sent_at: string | null
          revoked_at: string | null
          revoked_by: string | null
          revoked_reason: string | null
          student_name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auto_issued?: boolean
          certificate_number: string
          certificate_type?: string
          course_id?: string | null
          course_name: string
          created_at?: string | null
          date_issued?: string | null
          faculty_id: string
          id?: string
          issued_at?: string | null
          issued_by?: string
          issued_email_sent_at?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          revoked_reason?: string | null
          student_name?: string | null
          updated_at?: string | null
        }
        Update: {
          auto_issued?: boolean
          certificate_number?: string
          certificate_type?: string
          course_id?: string | null
          course_name?: string
          created_at?: string | null
          date_issued?: string | null
          faculty_id?: string
          id?: string
          issued_at?: string | null
          issued_by?: string
          issued_email_sent_at?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          revoked_reason?: string | null
          student_name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      certified_attempts: {
        Row: {
          candidate_name: string | null
          certificate_number: string | null
          created_at: string
          id: string
          order_id: string
          passed: boolean
          score: number
          track: string
        }
        ComputedFields: never
        Insert: {
          candidate_name?: string | null
          certificate_number?: string | null
          created_at?: string
          id?: string
          order_id: string
          passed: boolean
          score: number
          track: string
        }
        Update: {
          candidate_name?: string | null
          certificate_number?: string | null
          created_at?: string
          id?: string
          order_id?: string
          passed?: boolean
          score?: number
          track?: string
        }
        Relationships: [
          {
            foreignKeyName: "certified_attempts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "product_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      class_reminder_sends: {
        Row: {
          email: string | null
          faculty_id: string
          lecture_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          faculty_id: string
          lecture_id: string
          sent_at?: string
        }
        Update: {
          email?: string | null
          faculty_id?: string
          lecture_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_reminder_sends_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
        ]
      }
      class_tasks: {
        Row: {
          class_number: number
          course_id: string
          created_at: string
          task: string
          updated_at: string
          written_by: string
        }
        ComputedFields: never
        Insert: {
          class_number: number
          course_id: string
          created_at?: string
          task: string
          updated_at?: string
          written_by?: string
        }
        Update: {
          class_number?: number
          course_id?: string
          created_at?: string
          task?: string
          updated_at?: string
          written_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_tasks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      class_videos: {
        Row: {
          class_number: number
          course_id: string
          created_at: string
          created_by: string | null
          id: string
          position: number
          source: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          class_number: number
          course_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          source?: string
          title: string
          url: string
        }
        Update: {
          class_number?: number
          course_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          source?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_videos_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_enrollments: {
        Row: {
          course_id: string
          created_at: string
          enrollment_date: string
          faculty_id: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          enrollment_date?: string
          faculty_id: string
          id?: string
          status?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          enrollment_date?: string
          faculty_id?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_enrollments_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculty_ids"
            referencedColumns: ["faculty_id"]
          },
        ]
      }
      course_progress: {
        Row: {
          classes_completed: number | null
          completed_at: string | null
          course_id: string
          created_at: string
          faculty_id: string
          id: string
          last_accessed: string
          progress_percentage: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classes_completed?: number | null
          completed_at?: string | null
          course_id: string
          created_at?: string
          faculty_id: string
          id?: string
          last_accessed?: string
          progress_percentage?: number
          updated_at?: string
        }
        Update: {
          classes_completed?: number | null
          completed_at?: string | null
          course_id?: string
          created_at?: string
          faculty_id?: string
          id?: string
          last_accessed?: string
          progress_percentage?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_progress_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculty_ids"
            referencedColumns: ["faculty_id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string
          department: string
          description: string | null
          duration_weeks: number | null
          id: string
          level: string
          name: string
          plan_required: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department: string
          description?: string | null
          duration_weeks?: number | null
          id?: string
          level?: string
          name: string
          plan_required?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string
          description?: string | null
          duration_weeks?: number | null
          id?: string
          level?: string
          name?: string
          plan_required?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      cron_secrets: {
        Row: {
          created_at: string
          job: string
          secret: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          job: string
          secret: string
        }
        Update: {
          created_at?: string
          job?: string
          secret?: string
        }
        Relationships: []
      }
      enrollment_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          enrollment_id: string
          id: string
          paid_at: string | null
          payment_reference: string | null
          receipt_sent_at: string | null
          status: string
          tx_ref: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          enrollment_id: string
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          receipt_sent_at?: string | null
          status?: string
          tx_ref: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          enrollment_id?: string
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          receipt_sent_at?: string | null
          status?: string
          tx_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          amount_due: number | null
          amount_paid: number | null
          auto_cancelled_at: string | null
          balance_due: number | null
          balance_due_by: string | null
          balance_paid_at: string | null
          cancel_email_sent_at: string | null
          coupon_code: string | null
          created_at: string
          currency: string | null
          enrollment_date: string
          faculty_id: string
          id: string
          instalment_total: number | null
          learning_mode: string | null
          paid_at: string | null
          pay_link_created_at: string | null
          pay_link_disabled_at: string | null
          pay_link_reminder_sent_at: string | null
          pay_link_sent_at: string | null
          pay_link_skipped_reason: string | null
          pay_link_url: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_reminder_sent_at: string | null
          plan_name: string
          recovered_at: string | null
          recovered_email_sent_at: string | null
          ref_code: string | null
          requested_selection: Json | null
          status: string
          tx_ref: string | null
        }
        ComputedFields: never
        Insert: {
          amount_due?: number | null
          amount_paid?: number | null
          auto_cancelled_at?: string | null
          balance_due?: number | null
          balance_due_by?: string | null
          balance_paid_at?: string | null
          cancel_email_sent_at?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string | null
          enrollment_date?: string
          faculty_id: string
          id?: string
          instalment_total?: number | null
          learning_mode?: string | null
          paid_at?: string | null
          pay_link_created_at?: string | null
          pay_link_disabled_at?: string | null
          pay_link_reminder_sent_at?: string | null
          pay_link_sent_at?: string | null
          pay_link_skipped_reason?: string | null
          pay_link_url?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_reminder_sent_at?: string | null
          plan_name: string
          recovered_at?: string | null
          recovered_email_sent_at?: string | null
          ref_code?: string | null
          requested_selection?: Json | null
          status?: string
          tx_ref?: string | null
        }
        Update: {
          amount_due?: number | null
          amount_paid?: number | null
          auto_cancelled_at?: string | null
          balance_due?: number | null
          balance_due_by?: string | null
          balance_paid_at?: string | null
          cancel_email_sent_at?: string | null
          coupon_code?: string | null
          created_at?: string
          currency?: string | null
          enrollment_date?: string
          faculty_id?: string
          id?: string
          instalment_total?: number | null
          learning_mode?: string | null
          paid_at?: string | null
          pay_link_created_at?: string | null
          pay_link_disabled_at?: string | null
          pay_link_reminder_sent_at?: string | null
          pay_link_sent_at?: string | null
          pay_link_skipped_reason?: string | null
          pay_link_url?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_reminder_sent_at?: string | null
          plan_name?: string
          recovered_at?: string | null
          recovered_email_sent_at?: string | null
          ref_code?: string | null
          requested_selection?: Json | null
          status?: string
          tx_ref?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculty_ids"
            referencedColumns: ["faculty_id"]
          },
        ]
      }
      event_scrape_runs: {
        Row: {
          duration_ms: number | null
          error: string | null
          id: string
          ran_at: string
          report: NonNullable<Json>
          success: boolean
          trigger: string
          upserted: number
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error?: string | null
          id?: string
          ran_at?: string
          report?: NonNullable<Json>
          success: boolean
          trigger?: string
          upserted?: number
        }
        Update: {
          duration_ms?: number | null
          error?: string | null
          id?: string
          ran_at?: string
          report?: NonNullable<Json>
          success?: boolean
          trigger?: string
          upserted?: number
        }
        Relationships: []
      }
      events: {
        Row: {
          address: string | null
          category: string
          city: string | null
          country: string | null
          created_at: string
          currency: string | null
          date_text: string | null
          description: string
          ends_at: string | null
          first_seen_at: string
          format: string
          id: string
          image_url: string | null
          is_expired: boolean
          is_featured: boolean
          is_free: boolean
          last_seen_at: string
          lat: number | null
          lng: number | null
          organizer: string
          price_text: string | null
          slug: string
          source_platform: string
          source_url: string
          starts_at: string | null
          state: string | null
          tags: string[]
          timezone: string | null
          title: string
          updated_at: string
          venue_name: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          date_text?: string | null
          description: string
          ends_at?: string | null
          first_seen_at?: string
          format?: string
          id?: string
          image_url?: string | null
          is_expired?: boolean
          is_featured?: boolean
          is_free?: boolean
          last_seen_at?: string
          lat?: number | null
          lng?: number | null
          organizer: string
          price_text?: string | null
          slug: string
          source_platform: string
          source_url: string
          starts_at?: string | null
          state?: string | null
          tags?: string[]
          timezone?: string | null
          title: string
          updated_at?: string
          venue_name?: string | null
        }
        Update: {
          address?: string | null
          category?: string
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          date_text?: string | null
          description?: string
          ends_at?: string | null
          first_seen_at?: string
          format?: string
          id?: string
          image_url?: string | null
          is_expired?: boolean
          is_featured?: boolean
          is_free?: boolean
          last_seen_at?: string
          lat?: number | null
          lng?: number | null
          organizer?: string
          price_text?: string | null
          slug?: string
          source_platform?: string
          source_url?: string
          starts_at?: string | null
          state?: string | null
          tags?: string[]
          timezone?: string | null
          title?: string
          updated_at?: string
          venue_name?: string | null
        }
        Relationships: []
      }
      faculty_ids: {
        Row: {
          course_interest: string
          created_at: string
          department: string | null
          email: string
          faculty_id: string
          hear_about_us: string
          id: string
          name: string
          phone: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_interest: string
          created_at?: string
          department?: string | null
          email: string
          faculty_id: string
          hear_about_us: string
          id?: string
          name: string
          phone: string
          status?: string
          updated_at?: string
        }
        Update: {
          course_interest?: string
          created_at?: string
          department?: string | null
          email?: string
          faculty_id?: string
          hear_about_us?: string
          id?: string
          name?: string
          phone?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      field_rep_payouts: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          paid_on: string
          rep_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          paid_on?: string
          rep_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          paid_on?: string
          rep_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "field_rep_payouts_rep_id_fkey"
            columns: ["rep_id"]
            isOneToOne: false
            referencedRelation: "field_reps"
            referencedColumns: ["id"]
          },
        ]
      }
      field_reps: {
        Row: {
          area: string | null
          code: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          status?: string
        }
        Update: {
          area?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      gadget_prices: {
        Row: {
          active: boolean
          brand: string
          brand_slug: string
          category: string
          checked_at: string
          checked_by: string | null
          condition: string
          created_at: string
          currency: string
          id: string
          model: string
          notes: string | null
          price_high: number
          price_low: number
          slug: string
          source: string
          source_url: string | null
          specs: string[]
          updated_at: string
          variant: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand: string
          brand_slug: string
          category: string
          checked_at: string
          checked_by?: string | null
          condition: string
          created_at?: string
          currency?: string
          id?: string
          model: string
          notes?: string | null
          price_high: number
          price_low: number
          slug: string
          source: string
          source_url?: string | null
          specs?: string[]
          updated_at?: string
          variant?: string | null
          verification_status?: string
        }
        Update: {
          active?: boolean
          brand?: string
          brand_slug?: string
          category?: string
          checked_at?: string
          checked_by?: string | null
          condition?: string
          created_at?: string
          currency?: string
          id?: string
          model?: string
          notes?: string | null
          price_high?: number
          price_low?: number
          slug?: string
          source?: string
          source_url?: string | null
          specs?: string[]
          updated_at?: string
          variant?: string | null
          verification_status?: string
        }
        Relationships: []
      }
      graduate_review_requests: {
        Row: {
          certificate_number: string | null
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          certificate_number?: string | null
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          certificate_number?: string | null
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      hr_api_audit: {
        Row: {
          changes: NonNullable<Json>
          created_at: string
          endpoint: string
          id: string
          method: string
          status: number
        }
        ComputedFields: never
        Insert: {
          changes?: NonNullable<Json>
          created_at?: string
          endpoint: string
          id?: string
          method: string
          status: number
        }
        Update: {
          changes?: NonNullable<Json>
          created_at?: string
          endpoint?: string
          id?: string
          method?: string
          status?: number
        }
        Relationships: []
      }
      hr_email_templates: {
        Row: {
          body: string
          key: string
          subject: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          key: string
          subject: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          key?: string
          subject?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      intakes: {
        Row: {
          campus: string | null
          created_at: string
          created_by: string | null
          department_slug: string | null
          enrol_by: string | null
          id: string
          learning_mode: string
          note: string | null
          published: boolean
          seats: number | null
          starts_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campus?: string | null
          created_at?: string
          created_by?: string | null
          department_slug?: string | null
          enrol_by?: string | null
          id?: string
          learning_mode?: string
          note?: string | null
          published?: boolean
          seats?: number | null
          starts_on: string
          updated_at?: string
        }
        Update: {
          campus?: string | null
          created_at?: string
          created_by?: string | null
          department_slug?: string | null
          enrol_by?: string | null
          id?: string
          learning_mode?: string
          note?: string | null
          published?: boolean
          seats?: number | null
          starts_on?: string
          updated_at?: string
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          applied_at: string | null
          company: string
          cover_letter: string | null
          created_at: string | null
          faculty_id: string
          id: string
          position: string
          resume_url: string | null
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          company: string
          cover_letter?: string | null
          created_at?: string | null
          faculty_id: string
          id?: string
          position: string
          resume_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          applied_at?: string | null
          company?: string
          cover_letter?: string | null
          created_at?: string | null
          faculty_id?: string
          id?: string
          position?: string
          resume_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          company: string
          country: string | null
          created_at: string
          description: string
          employment_type: string
          first_seen_at: string
          id: string
          is_expired: boolean
          is_remote: boolean
          last_seen_at: string
          location: string | null
          posted_at: string | null
          salary_currency: string | null
          salary_max: number | null
          salary_min: number | null
          salary_unit: string | null
          slug: string
          source_platform: string
          source_url: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company: string
          country?: string | null
          created_at?: string
          description: string
          employment_type?: string
          first_seen_at?: string
          id?: string
          is_expired?: boolean
          is_remote?: boolean
          last_seen_at?: string
          location?: string | null
          posted_at?: string | null
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_unit?: string | null
          slug: string
          source_platform: string
          source_url: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          company?: string
          country?: string | null
          created_at?: string
          description?: string
          employment_type?: string
          first_seen_at?: string
          id?: string
          is_expired?: boolean
          is_remote?: boolean
          last_seen_at?: string
          location?: string | null
          posted_at?: string | null
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_unit?: string | null
          slug?: string
          source_platform?: string
          source_url?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lead_email_followups: {
        Row: {
          created_at: string
          email: string
          interest: string
          last_sent_at: string | null
          lead_created_at: string
          lead_id: string
          name: string | null
          next_due_at: string | null
          steps_sent: number
          stop_reason: string | null
          stopped_at: string | null
          unsubscribe_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          interest: string
          last_sent_at?: string | null
          lead_created_at: string
          lead_id: string
          name?: string | null
          next_due_at?: string | null
          steps_sent?: number
          stop_reason?: string | null
          stopped_at?: string | null
          unsubscribe_token?: string
        }
        Update: {
          created_at?: string
          email?: string
          interest?: string
          last_sent_at?: string | null
          lead_created_at?: string
          lead_id?: string
          name?: string | null
          next_due_at?: string | null
          steps_sent?: number
          stop_reason?: string | null
          stopped_at?: string | null
          unsubscribe_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_email_followups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          channel: string
          contact: string
          created_at: string
          email: string | null
          email_marketing_opt_in: boolean
          email_marketing_opt_in_at: string | null
          email_marketing_opt_in_version: string | null
          id: string
          interest: string
          location: string | null
          name: string | null
          notes: string | null
          ref_code: string | null
          school: string | null
          source: string | null
          status: string
          status_updated_at: string | null
          whatsapp_last_inbound_at: string | null
          whatsapp_opt_in: boolean
          whatsapp_opt_in_at: string | null
          whatsapp_opt_in_version: string | null
          whatsapp_opt_out_at: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          contact: string
          created_at?: string
          email?: string | null
          email_marketing_opt_in?: boolean
          email_marketing_opt_in_at?: string | null
          email_marketing_opt_in_version?: string | null
          id?: string
          interest: string
          location?: string | null
          name?: string | null
          notes?: string | null
          ref_code?: string | null
          school?: string | null
          source?: string | null
          status?: string
          status_updated_at?: string | null
          whatsapp_last_inbound_at?: string | null
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
          whatsapp_opt_in_version?: string | null
          whatsapp_opt_out_at?: string | null
        }
        Update: {
          channel?: string
          contact?: string
          created_at?: string
          email?: string | null
          email_marketing_opt_in?: boolean
          email_marketing_opt_in_at?: string | null
          email_marketing_opt_in_version?: string | null
          id?: string
          interest?: string
          location?: string | null
          name?: string | null
          notes?: string | null
          ref_code?: string | null
          school?: string | null
          source?: string | null
          status?: string
          status_updated_at?: string | null
          whatsapp_last_inbound_at?: string | null
          whatsapp_opt_in?: boolean
          whatsapp_opt_in_at?: string | null
          whatsapp_opt_in_version?: string | null
          whatsapp_opt_out_at?: string | null
        }
        Relationships: []
      }
      lectures: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          scheduled_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          scheduled_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          scheduled_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lectures_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_settings: {
        Row: {
          auto_match_paused: boolean
          id: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_match_paused?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_match_paused?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      partner_listings: {
        Row: {
          apply_url: string | null
          created_at: string
          deadline: string | null
          description: string
          expires_at: string | null
          id: string
          is_active: boolean
          is_paid_placement: boolean
          kind: string
          location: string | null
          organisation: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apply_url?: string | null
          created_at?: string
          deadline?: string | null
          description: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          is_paid_placement?: boolean
          kind: string
          location?: string | null
          organisation: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          apply_url?: string | null
          created_at?: string
          deadline?: string | null
          description?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          is_paid_placement?: boolean
          kind?: string
          location?: string | null
          organisation?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payout_accounts: {
        Row: {
          account_name: string | null
          account_number: string
          active: boolean
          bank_code: string
          bank_name: string
          created_at: string
          entered_by: string | null
          entered_via: string
          guardian_name: string | null
          guardian_whatsapp: string | null
          holder: string
          id: string
          replaced_at: string | null
          resolved_at: string | null
          talent_profile_id: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string | null
          account_number: string
          active?: boolean
          bank_code: string
          bank_name: string
          created_at?: string
          entered_by?: string | null
          entered_via?: string
          guardian_name?: string | null
          guardian_whatsapp?: string | null
          holder?: string
          id?: string
          replaced_at?: string | null
          resolved_at?: string | null
          talent_profile_id: string
        }
        Update: {
          account_name?: string | null
          account_number?: string
          active?: boolean
          bank_code?: string
          bank_name?: string
          created_at?: string
          entered_by?: string | null
          entered_via?: string
          guardian_name?: string | null
          guardian_whatsapp?: string | null
          holder?: string
          id?: string
          replaced_at?: string | null
          resolved_at?: string | null
          talent_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_accounts_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_events: {
        Row: {
          created_at: string
          detail: NonNullable<Json>
          id: number
          kind: string
          run_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: NonNullable<Json>
          id?: number
          kind: string
          run_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: NonNullable<Json>
          id?: number
          kind?: string
          run_id?: string | null
        }
        Relationships: []
      }
      payout_items: {
        Row: {
          account_id: string | null
          account_name: string | null
          account_number: string | null
          amount: number
          bank_code: string | null
          bank_name: string | null
          category: string | null
          cleared: boolean
          cleared_note: string | null
          contact: string | null
          created_at: string
          failure: string | null
          fee: number | null
          flw_transfer_id: number | null
          fraud_open: boolean
          gate: string
          gate_reasons: string[]
          gated_at: string | null
          id: string
          live: boolean
          paid_at: string | null
          payee: string | null
          pr_id: string
          reference: string
          run_id: string
          sent_at: string | null
          sheet_row: number | null
          sheet_synced_at: string | null
          slack_noted_at: string | null
          status: string
          talent_profile_id: string | null
          task: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          account_name?: string | null
          account_number?: string | null
          amount: number
          bank_code?: string | null
          bank_name?: string | null
          category?: string | null
          cleared?: boolean
          cleared_note?: string | null
          contact?: string | null
          created_at?: string
          failure?: string | null
          fee?: number | null
          flw_transfer_id?: number | null
          fraud_open?: boolean
          gate?: string
          gate_reasons?: string[]
          gated_at?: string | null
          id?: string
          live?: boolean
          paid_at?: string | null
          payee?: string | null
          pr_id: string
          reference: string
          run_id: string
          sent_at?: string | null
          sheet_row?: number | null
          sheet_synced_at?: string | null
          slack_noted_at?: string | null
          status?: string
          talent_profile_id?: string | null
          task?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          account_name?: string | null
          account_number?: string | null
          amount?: number
          bank_code?: string | null
          bank_name?: string | null
          category?: string | null
          cleared?: boolean
          cleared_note?: string | null
          contact?: string | null
          created_at?: string
          failure?: string | null
          fee?: number | null
          flw_transfer_id?: number | null
          fraud_open?: boolean
          gate?: string
          gate_reasons?: string[]
          gated_at?: string | null
          id?: string
          live?: boolean
          paid_at?: string | null
          payee?: string | null
          pr_id?: string
          reference?: string
          run_id?: string
          sent_at?: string | null
          sheet_row?: number | null
          sheet_synced_at?: string | null
          slack_noted_at?: string | null
          status?: string
          talent_profile_id?: string | null
          task?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_items_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "payout_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payout_items_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "payout_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payout_items_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_runs: {
        Row: {
          fee_total: number
          finished_at: string | null
          id: string
          last_balance: number | null
          last_checked_at: string | null
          locked_at: string
          mode: string
          note: string | null
          pay_date: string
          payable_total: number
          required_balance: number
          short_alerted_at: string | null
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          fee_total?: number
          finished_at?: string | null
          id: string
          last_balance?: number | null
          last_checked_at?: string | null
          locked_at?: string
          mode?: string
          note?: string | null
          pay_date: string
          payable_total?: number
          required_balance?: number
          short_alerted_at?: string | null
          started_at?: string | null
          status?: string
        }
        Update: {
          fee_total?: number
          finished_at?: string | null
          id?: string
          last_balance?: number | null
          last_checked_at?: string | null
          locked_at?: string
          mode?: string
          note?: string | null
          pay_date?: string
          payable_total?: number
          required_balance?: number
          short_alerted_at?: string | null
          started_at?: string | null
          status?: string
        }
        Relationships: []
      }
      payout_settings: {
        Row: {
          hold: boolean
          hold_reason: string | null
          hold_set_at: string | null
          hold_set_by: string | null
          id: number
          live_enabled: boolean
          live_enabled_note: string | null
          sheet_hold: boolean
          sheet_hold_note: string | null
          sheet_synced_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          hold?: boolean
          hold_reason?: string | null
          hold_set_at?: string | null
          hold_set_by?: string | null
          id?: number
          live_enabled?: boolean
          live_enabled_note?: string | null
          sheet_hold?: boolean
          sheet_hold_note?: string | null
          sheet_synced_at?: string | null
          updated_at?: string
        }
        Update: {
          hold?: boolean
          hold_reason?: string | null
          hold_set_at?: string | null
          hold_set_by?: string | null
          id?: number
          live_enabled?: boolean
          live_enabled_note?: string | null
          sheet_hold?: boolean
          sheet_hold_note?: string | null
          sheet_synced_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      product_orders: {
        Row: {
          admin_email_sent_at: string | null
          amount_due: number
          buyer_email_sent_at: string | null
          created_at: string
          currency: string
          email: string
          fulfilled_at: string | null
          fulfilled_by: string | null
          id: string
          items: string[]
          lead_id: string | null
          name: string | null
          notes: string | null
          paid_at: string | null
          payment_reference: string | null
          phone: string | null
          recovered_at: string | null
          school: string | null
          status: string
          tx_ref: string
        }
        ComputedFields: never
        Insert: {
          admin_email_sent_at?: string | null
          amount_due: number
          buyer_email_sent_at?: string | null
          created_at?: string
          currency?: string
          email: string
          fulfilled_at?: string | null
          fulfilled_by?: string | null
          id?: string
          items: string[]
          lead_id?: string | null
          name?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          phone?: string | null
          recovered_at?: string | null
          school?: string | null
          status?: string
          tx_ref: string
        }
        Update: {
          admin_email_sent_at?: string | null
          amount_due?: number
          buyer_email_sent_at?: string | null
          created_at?: string
          currency?: string
          email?: string
          fulfilled_at?: string | null
          fulfilled_by?: string | null
          id?: string
          items?: string[]
          lead_id?: string | null
          name?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          phone?: string | null
          recovered_at?: string | null
          school?: string | null
          status?: string
          tx_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_orders_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          cohort_month: number | null
          cohort_year: number | null
          created_at: string
          department: string | null
          email: string
          faculty_id: string | null
          id: string
          learning_mode: string | null
          location: string | null
          name: string
          onboarding_email_sent_at: string | null
          phone: string | null
          slack_channel_id: string | null
          slack_channel_name: string | null
          slack_joined_at: string | null
          slack_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cohort_month?: number | null
          cohort_year?: number | null
          created_at?: string
          department?: string | null
          email?: string
          faculty_id?: string | null
          id: string
          learning_mode?: string | null
          location?: string | null
          name?: string
          onboarding_email_sent_at?: string | null
          phone?: string | null
          slack_channel_id?: string | null
          slack_channel_name?: string | null
          slack_joined_at?: string | null
          slack_user_id?: string | null
          updated_at?: string
        }
        Update: {
          cohort_month?: number | null
          cohort_year?: number | null
          created_at?: string
          department?: string | null
          email?: string
          faculty_id?: string | null
          id?: string
          learning_mode?: string | null
          location?: string | null
          name?: string
          onboarding_email_sent_at?: string | null
          phone?: string | null
          slack_channel_id?: string | null
          slack_channel_name?: string | null
          slack_joined_at?: string | null
          slack_user_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          currency: string
          discount_amount: number
          earned_at: string | null
          id: string
          paid_out_at: string | null
          paid_out_by: string | null
          referred_user_id: string
          referrer_user_id: string
          reward_amount: number
          status: string
          tx_ref: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          currency: string
          discount_amount: number
          earned_at?: string | null
          id?: string
          paid_out_at?: string | null
          paid_out_by?: string | null
          referred_user_id: string
          referrer_user_id: string
          reward_amount: number
          status?: string
          tx_ref: string
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string
          discount_amount?: number
          earned_at?: string | null
          id?: string
          paid_out_at?: string | null
          paid_out_by?: string | null
          referred_user_id?: string
          referrer_user_id?: string
          reward_amount?: number
          status?: string
          tx_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "referral_codes"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "referrals_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_user_id_fkey"
            columns: ["referrer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_tx_ref_fkey"
            columns: ["tx_ref"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["tx_ref"]
          },
        ]
      }
      review_jobs: {
        Row: {
          conversation_id: string | null
          created_at: string
          due_at: string | null
          family: string
          grade: number | null
          graded_at: string | null
          id: string
          kind: string
          pay_synced: boolean
          reason: string | null
          reviewer_id: string | null
          reworks: number
          status: string
          submission_id: string
          talent_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_id?: string | null
          created_at?: string
          due_at?: string | null
          family: string
          grade?: number | null
          graded_at?: string | null
          id?: string
          kind?: string
          pay_synced?: boolean
          reason?: string | null
          reviewer_id?: string | null
          reworks?: number
          status?: string
          submission_id: string
          talent_user_id?: string | null
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          due_at?: string | null
          family?: string
          grade?: number | null
          graded_at?: string | null
          id?: string
          kind?: string
          pay_synced?: boolean
          reason?: string | null
          reviewer_id?: string | null
          reworks?: number
          status?: string
          submission_id?: string
          talent_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_jobs_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "talent_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      review_trials: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          family: string
          finished_at: string | null
          id: string
          items: string[]
          result: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          family: string
          finished_at?: string | null
          id?: string
          items: string[]
          result?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          family?: string
          finished_at?: string | null
          id?: string
          items?: string[]
          result?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      role_matches: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          reason: string | null
          role_id: string
          score: number
          slack_invited_at: string | null
          source: string
          status: string
          talent_profile_id: string
          trial_due_at: string | null
          trial_started_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          role_id: string
          score?: number
          slack_invited_at?: string | null
          source?: string
          status?: string
          talent_profile_id: string
          trial_due_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          role_id?: string
          score?: number
          slack_invited_at?: string | null
          source?: string
          status?: string
          talent_profile_id?: string
          trial_due_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_matches_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "talent_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_matches_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_job_runs: {
        Row: {
          duration_ms: number | null
          error: string | null
          id: string
          items: number
          job: string
          ran_at: string
          report: NonNullable<Json>
          success: boolean
          trigger: string
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error?: string | null
          id?: string
          items?: number
          job: string
          ran_at?: string
          report?: NonNullable<Json>
          success: boolean
          trigger?: string
        }
        Update: {
          duration_ms?: number | null
          error?: string | null
          id?: string
          items?: number
          job?: string
          ran_at?: string
          report?: NonNullable<Json>
          success?: boolean
          trigger?: string
        }
        Relationships: []
      }
      slack_assistant_log: {
        Row: {
          answer: string | null
          channel_id: string
          created_at: string
          event_id: string
          id: string
          question: string | null
          status: string
          thread_ts: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          channel_id: string
          created_at?: string
          event_id: string
          id?: string
          question?: string | null
          status?: string
          thread_ts: string
          user_id?: string | null
        }
        Update: {
          answer?: string | null
          channel_id?: string
          created_at?: string
          event_id?: string
          id?: string
          question?: string | null
          status?: string
          thread_ts?: string
          user_id?: string | null
        }
        Relationships: []
      }
      slack_newlink_sends: {
        Row: {
          email: string
          kind: string
          recipient_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          email: string
          kind: string
          recipient_id: string
          sent_at?: string
        }
        Update: {
          email?: string
          kind?: string
          recipient_id?: string
          sent_at?: string
        }
        Relationships: []
      }
      slack_welcome_dms: {
        Row: {
          sent_at: string
          slack_user_id: string
          source: string
          talent_profile_id: string | null
          task_ids: string[]
        }
        ComputedFields: never
        Insert: {
          sent_at?: string
          slack_user_id: string
          source?: string
          talent_profile_id?: string | null
          task_ids?: string[]
        }
        Update: {
          sent_at?: string
          slack_user_id?: string
          source?: string
          talent_profile_id?: string | null
          task_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "slack_welcome_dms_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_class_briefings: {
        Row: {
          class_key: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          class_key: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          class_key?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      student_deliverables: {
        Row: {
          ai_attempts: number
          ai_confidence: number | null
          ai_feedback: string | null
          ai_reviewed_at: string | null
          ai_score: number | null
          ai_status: string
          ai_verdict: string | null
          class_number: number | null
          course_id: string | null
          course_name: string | null
          created_at: string
          faculty_id: string
          id: string
          proof_url: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          score: number | null
          status: string
          summary: string | null
          title: string
          updated_at: string
          user_id: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          ai_attempts?: number
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_reviewed_at?: string | null
          ai_score?: number | null
          ai_status?: string
          ai_verdict?: string | null
          class_number?: number | null
          course_id?: string | null
          course_name?: string | null
          created_at?: string
          faculty_id: string
          id?: string
          proof_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          score?: number | null
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
          user_id?: string
          week_of?: string
        }
        Update: {
          ai_attempts?: number
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_reviewed_at?: string | null
          ai_score?: number | null
          ai_status?: string
          ai_verdict?: string | null
          class_number?: number | null
          course_id?: string | null
          course_name?: string | null
          created_at?: string
          faculty_id?: string
          id?: string
          proof_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          score?: number | null
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_deliverables_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      supported_businesses: {
        Row: {
          kind: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          kind?: string
          name: string
          updated_at?: string
        }
        Update: {
          kind?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      talent_applications: {
        Row: {
          created_at: string
          id: string
          message: string | null
          role_id: string
          status: string
          talent_profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          role_id: string
          status?: string
          talent_profile_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          role_id?: string
          status?: string
          talent_profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_applications_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "talent_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_applications_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_deliverables: {
        Row: {
          created_at: string
          id: string
          link_url: string | null
          reviewer_note: string | null
          role_id: string
          status: string
          summary: string | null
          talent_profile_id: string
          title: string
          updated_at: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link_url?: string | null
          reviewer_note?: string | null
          role_id: string
          status?: string
          summary?: string | null
          talent_profile_id: string
          title: string
          updated_at?: string
          week_of?: string
        }
        Update: {
          created_at?: string
          id?: string
          link_url?: string | null
          reviewer_note?: string | null
          role_id?: string
          status?: string
          summary?: string | null
          talent_profile_id?: string
          title?: string
          updated_at?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_deliverables_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "talent_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_deliverables_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_engagements: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          ended_on: string | null
          id: string
          note: string | null
          role_id: string | null
          started_on: string
          status: string
          talent_profile_id: string
          updated_at: string
          weekly_amount: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          ended_on?: string | null
          id?: string
          note?: string | null
          role_id?: string | null
          started_on?: string
          status?: string
          talent_profile_id: string
          updated_at?: string
          weekly_amount?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          ended_on?: string | null
          id?: string
          note?: string | null
          role_id?: string | null
          started_on?: string
          status?: string
          talent_profile_id?: string
          updated_at?: string
          weekly_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "talent_engagements_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "talent_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_engagements_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_interest_requests: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          message: string | null
          notify_token: string | null
          requester_contact: string
          requester_name: string
          requester_org: string | null
          source: string
          status: string
          talent_profile_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          notify_token?: string | null
          requester_contact: string
          requester_name: string
          requester_org?: string | null
          source?: string
          status?: string
          talent_profile_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          notify_token?: string | null
          requester_contact?: string
          requester_name?: string
          requester_org?: string | null
          source?: string
          status?: string
          talent_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_interest_requests_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          role_id: string | null
          source: string
          talent_profile_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          role_id?: string | null
          source?: string
          talent_profile_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          role_id?: string | null
          source?: string
          talent_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_notes_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "talent_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_notes_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_payouts: {
        Row: {
          amount: number
          category: string | null
          currency: string
          id: string
          kind: string
          payee: string | null
          payout_date: string | null
          source_ref: string
          status: string
          synced_at: string
          talent_profile_id: string | null
          task: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          currency?: string
          id?: string
          kind?: string
          payee?: string | null
          payout_date?: string | null
          source_ref: string
          status?: string
          synced_at?: string
          talent_profile_id?: string | null
          task: string
        }
        Update: {
          amount?: number
          category?: string | null
          currency?: string
          id?: string
          kind?: string
          payee?: string | null
          payout_date?: string | null
          source_ref?: string
          status?: string
          synced_at?: string
          talent_profile_id?: string | null
          task?: string
        }
        Relationships: [
          {
            foreignKeyName: "talent_payouts_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_profiles: {
        Row: {
          admin_notes: string | null
          approved_at: string | null
          availability: string
          bio: string | null
          certifications: NonNullable<Json>
          city: string | null
          client_interest_note: string | null
          contractor_terms_at: string | null
          country: string
          created_at: string
          cv_parsed_at: string | null
          cv_path: string | null
          education: NonNullable<Json>
          email: string | null
          experiences: NonNullable<Json>
          faculty_id: string | null
          full_name: string
          github_url: string | null
          headline: string | null
          hours_per_week: number | null
          id: string
          intro_video_url: string | null
          invited_by: string | null
          is_client_interested: boolean
          is_public: boolean
          is_vetted: boolean
          ladder_step: string
          languages: string[]
          linkedin_url: string | null
          phone: string | null
          portfolio_url: string | null
          profile_strength: number
          rate_amount: number | null
          rate_currency: string
          skill_details: NonNullable<Json>
          skills: string[]
          slack_general_joined_at: string | null
          slack_invite_count: number
          slack_invite_sent_at: string | null
          slack_user_id: string | null
          source: string
          task_family: string | null
          tools: string[]
          updated_at: string
          user_id: string | null
          vetted_at: string | null
          whatsapp: string | null
          work_mode: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          approved_at?: string | null
          availability?: string
          bio?: string | null
          certifications?: NonNullable<Json>
          city?: string | null
          client_interest_note?: string | null
          contractor_terms_at?: string | null
          country?: string
          created_at?: string
          cv_parsed_at?: string | null
          cv_path?: string | null
          education?: NonNullable<Json>
          email?: string | null
          experiences?: NonNullable<Json>
          faculty_id?: string | null
          full_name: string
          github_url?: string | null
          headline?: string | null
          hours_per_week?: number | null
          id?: string
          intro_video_url?: string | null
          invited_by?: string | null
          is_client_interested?: boolean
          is_public?: boolean
          is_vetted?: boolean
          ladder_step?: string
          languages?: string[]
          linkedin_url?: string | null
          phone?: string | null
          portfolio_url?: string | null
          profile_strength?: number
          rate_amount?: number | null
          rate_currency?: string
          skill_details?: NonNullable<Json>
          skills?: string[]
          slack_general_joined_at?: string | null
          slack_invite_count?: number
          slack_invite_sent_at?: string | null
          slack_user_id?: string | null
          source?: string
          task_family?: string | null
          tools?: string[]
          updated_at?: string
          user_id?: string | null
          vetted_at?: string | null
          whatsapp?: string | null
          work_mode?: string
          years_experience?: number | null
        }
        Update: {
          admin_notes?: string | null
          approved_at?: string | null
          availability?: string
          bio?: string | null
          certifications?: NonNullable<Json>
          city?: string | null
          client_interest_note?: string | null
          contractor_terms_at?: string | null
          country?: string
          created_at?: string
          cv_parsed_at?: string | null
          cv_path?: string | null
          education?: NonNullable<Json>
          email?: string | null
          experiences?: NonNullable<Json>
          faculty_id?: string | null
          full_name?: string
          github_url?: string | null
          headline?: string | null
          hours_per_week?: number | null
          id?: string
          intro_video_url?: string | null
          invited_by?: string | null
          is_client_interested?: boolean
          is_public?: boolean
          is_vetted?: boolean
          ladder_step?: string
          languages?: string[]
          linkedin_url?: string | null
          phone?: string | null
          portfolio_url?: string | null
          profile_strength?: number
          rate_amount?: number | null
          rate_currency?: string
          skill_details?: NonNullable<Json>
          skills?: string[]
          slack_general_joined_at?: string | null
          slack_invite_count?: number
          slack_invite_sent_at?: string | null
          slack_user_id?: string | null
          source?: string
          task_family?: string | null
          tools?: string[]
          updated_at?: string
          user_id?: string | null
          vetted_at?: string | null
          whatsapp?: string | null
          work_mode?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      talent_reviewers: {
        Row: {
          approved_at: string
          created_at: string
          family: string
          paused_reason: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          created_at?: string
          family: string
          paused_reason?: string | null
          status?: string
          user_id: string
        }
        Update: {
          approved_at?: string
          created_at?: string
          family?: string
          paused_reason?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      talent_roles: {
        Row: {
          applications_closed: boolean
          apply_deadline: string | null
          assessment_url: string | null
          auto_match_enabled: boolean
          auto_match_threshold: number
          budget_currency: string
          budget_max: number | null
          budget_min: number | null
          budget_unit: string
          category: string | null
          city: string | null
          company: string
          country: string
          created_at: string
          created_by: string | null
          description: string
          drive_url: string | null
          employment_type: string
          id: string
          interview_channel: string
          interview_url: string | null
          is_featured: boolean
          is_paid_training: boolean
          is_remote: boolean
          manager_user_id: string | null
          nice_to_have: string[]
          openings: number
          pay_text: string | null
          project_brief: string | null
          required_skills: string[]
          responsibilities: string[]
          role_kind: string
          selection_process: string
          seniority: string
          slack_channel_id: string | null
          slack_channel_url: string | null
          slug: string
          status: string
          summary: string
          task_board_url: string | null
          title: string
          trial_brief: string | null
          updated_at: string
          whatsapp_group_url: string | null
          work_trial_days: number
          work_trial_works: number
        }
        ComputedFields: never
        Insert: {
          applications_closed?: boolean
          apply_deadline?: string | null
          assessment_url?: string | null
          auto_match_enabled?: boolean
          auto_match_threshold?: number
          budget_currency?: string
          budget_max?: number | null
          budget_min?: number | null
          budget_unit?: string
          category?: string | null
          city?: string | null
          company?: string
          country?: string
          created_at?: string
          created_by?: string | null
          description: string
          drive_url?: string | null
          employment_type?: string
          id?: string
          interview_channel?: string
          interview_url?: string | null
          is_featured?: boolean
          is_paid_training?: boolean
          is_remote?: boolean
          manager_user_id?: string | null
          nice_to_have?: string[]
          openings?: number
          pay_text?: string | null
          project_brief?: string | null
          required_skills?: string[]
          responsibilities?: string[]
          role_kind?: string
          selection_process?: string
          seniority?: string
          slack_channel_id?: string | null
          slack_channel_url?: string | null
          slug: string
          status?: string
          summary: string
          task_board_url?: string | null
          title: string
          trial_brief?: string | null
          updated_at?: string
          whatsapp_group_url?: string | null
          work_trial_days?: number
          work_trial_works?: number
        }
        Update: {
          applications_closed?: boolean
          apply_deadline?: string | null
          assessment_url?: string | null
          auto_match_enabled?: boolean
          auto_match_threshold?: number
          budget_currency?: string
          budget_max?: number | null
          budget_min?: number | null
          budget_unit?: string
          category?: string | null
          city?: string | null
          company?: string
          country?: string
          created_at?: string
          created_by?: string | null
          description?: string
          drive_url?: string | null
          employment_type?: string
          id?: string
          interview_channel?: string
          interview_url?: string | null
          is_featured?: boolean
          is_paid_training?: boolean
          is_remote?: boolean
          manager_user_id?: string | null
          nice_to_have?: string[]
          openings?: number
          pay_text?: string | null
          project_brief?: string | null
          required_skills?: string[]
          responsibilities?: string[]
          role_kind?: string
          selection_process?: string
          seniority?: string
          slack_channel_id?: string | null
          slack_channel_url?: string | null
          slug?: string
          status?: string
          summary?: string
          task_board_url?: string | null
          title?: string
          trial_brief?: string | null
          updated_at?: string
          whatsapp_group_url?: string | null
          work_trial_days?: number
          work_trial_works?: number
        }
        Relationships: []
      }
      talent_sheet_evidence: {
        Row: {
          key: string
          sub_id: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          sub_id: string
          synced_at?: string
        }
        Update: {
          key?: string
          sub_id?: string
          synced_at?: string
        }
        Relationships: []
      }
      talent_submission_items: {
        Row: {
          created_at: string
          id: number
          key: string
          kind: string
          raw: string
          sheet_synced: boolean
          submission_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          key: string
          kind: string
          raw: string
          sheet_synced?: boolean
          submission_id: string
          version?: number
        }
        Update: {
          created_at?: string
          id?: never
          key?: string
          kind?: string
          raw?: string
          sheet_synced?: boolean
          submission_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "talent_submission_items_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "talent_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      talent_submissions: {
        Row: {
          ai_approved_at: string | null
          ai_note: string | null
          ai_status: string
          claim_id: string | null
          client: string | null
          created_at: string
          dup_other_talent: string[]
          dup_same_talent: string[]
          files: NonNullable<Json>
          id: string
          is_entry: boolean
          links: string[]
          logged_by: string | null
          note: string | null
          review_grade: number | null
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sheet_state: Json | null
          sheet_synced_at: string | null
          source: string
          spot_check: boolean
          staff_grade: number | null
          status: string
          sub_id: string | null
          sub_no: number
          talent_profile_id: string | null
          task_id: string
          task_title: string
          updated_at: string
          versions: number
          work_message_ids: string[]
        }
        ComputedFields: never
        Insert: {
          ai_approved_at?: string | null
          ai_note?: string | null
          ai_status?: string
          claim_id?: string | null
          client?: string | null
          created_at?: string
          dup_other_talent?: string[]
          dup_same_talent?: string[]
          files?: NonNullable<Json>
          id?: string
          is_entry?: boolean
          links?: string[]
          logged_by?: string | null
          note?: string | null
          review_grade?: number | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sheet_state?: Json | null
          sheet_synced_at?: string | null
          source?: string
          spot_check?: boolean
          staff_grade?: number | null
          status?: string
          sub_id?: never
          sub_no?: number
          talent_profile_id?: string | null
          task_id: string
          task_title: string
          updated_at?: string
          versions?: number
          work_message_ids?: string[]
        }
        Update: {
          ai_approved_at?: string | null
          ai_note?: string | null
          ai_status?: string
          claim_id?: string | null
          client?: string | null
          created_at?: string
          dup_other_talent?: string[]
          dup_same_talent?: string[]
          files?: NonNullable<Json>
          id?: string
          is_entry?: boolean
          links?: string[]
          logged_by?: string | null
          note?: string | null
          review_grade?: number | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sheet_state?: Json | null
          sheet_synced_at?: string | null
          source?: string
          spot_check?: boolean
          staff_grade?: number | null
          status?: string
          sub_id?: never
          sub_no?: number
          talent_profile_id?: string | null
          task_id?: string
          task_title?: string
          updated_at?: string
          versions?: number
          work_message_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "talent_submissions_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "task_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "talent_submissions_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_bank: {
        Row: {
          client: string | null
          contractor_pay: string | null
          done_when: string | null
          family: string
          id: string
          min_level: string
          sort: number
          status: string
          synced_at: string
          title: string
          trial_pay: string | null
          use_as: string
        }
        ComputedFields: never
        Insert: {
          client?: string | null
          contractor_pay?: string | null
          done_when?: string | null
          family: string
          id: string
          min_level?: string
          sort?: number
          status?: string
          synced_at?: string
          title: string
          trial_pay?: string | null
          use_as?: string
        }
        Update: {
          client?: string | null
          contractor_pay?: string | null
          done_when?: string | null
          family?: string
          id?: string
          min_level?: string
          sort?: number
          status?: string
          synced_at?: string
          title?: string
          trial_pay?: string | null
          use_as?: string
        }
        Relationships: []
      }
      task_claims: {
        Row: {
          ai_attempts: number
          ai_confidence: number | null
          ai_feedback: string | null
          ai_reviewed_at: string | null
          ai_score: number | null
          ai_status: string
          ai_verdict: string | null
          claimed_at: string
          fit_score: number | null
          id: string
          is_entry: boolean
          proof_note: string | null
          proof_url: string | null
          reviewed_by: string | null
          source_ref: string | null
          status: string
          status_at: string
          sub_id: string | null
          submit_count: number
          submitted_at: string | null
          talent_profile_id: string
          task_id: string
          task_title: string
        }
        ComputedFields: never
        Insert: {
          ai_attempts?: number
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_reviewed_at?: string | null
          ai_score?: number | null
          ai_status?: string
          ai_verdict?: string | null
          claimed_at?: string
          fit_score?: number | null
          id?: string
          is_entry?: boolean
          proof_note?: string | null
          proof_url?: string | null
          reviewed_by?: string | null
          source_ref?: string | null
          status?: string
          status_at?: string
          sub_id?: string | null
          submit_count?: number
          submitted_at?: string | null
          talent_profile_id: string
          task_id: string
          task_title: string
        }
        Update: {
          ai_attempts?: number
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_reviewed_at?: string | null
          ai_score?: number | null
          ai_status?: string
          ai_verdict?: string | null
          claimed_at?: string
          fit_score?: number | null
          id?: string
          is_entry?: boolean
          proof_note?: string | null
          proof_url?: string | null
          reviewed_by?: string | null
          source_ref?: string | null
          status?: string
          status_at?: string
          sub_id?: string | null
          submit_count?: number
          submitted_at?: string | null
          talent_profile_id?: string
          task_id?: string
          task_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_claims_talent_profile_id_fkey"
            columns: ["talent_profile_id"]
            isOneToOne: false
            referencedRelation: "talent_profiles"
            referencedColumns: ["id"]
          },
        ]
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
      whatsapp_account_state: {
        Row: {
          auto_answer_enabled: boolean
          id: number
          last_event: string | null
          sending_paused: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_answer_enabled?: boolean
          id?: number
          last_event?: string | null
          sending_paused?: boolean
          updated_at?: string
        }
        Update: {
          auto_answer_enabled?: boolean
          id?: number
          last_event?: string | null
          sending_paused?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_auto_replies: {
        Row: {
          acknowledged: boolean
          contact_name: string | null
          contact_phone: string
          created_at: string
          id: string
          inbound_text: string | null
          inbound_wa_message_id: string
          intent: string
          outcome: string
          reason: string | null
          reply_message_id: string | null
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          contact_name?: string | null
          contact_phone: string
          created_at?: string
          id?: string
          inbound_text?: string | null
          inbound_wa_message_id: string
          intent: string
          outcome: string
          reason?: string | null
          reply_message_id?: string | null
          resolved_at?: string | null
        }
        Update: {
          acknowledged?: boolean
          contact_name?: string | null
          contact_phone?: string
          created_at?: string
          id?: string
          inbound_text?: string | null
          inbound_wa_message_id?: string
          intent?: string
          outcome?: string
          reason?: string | null
          reply_message_id?: string | null
          resolved_at?: string | null
        }
        Relationships: []
      }
      whatsapp_campaign_sends: {
        Row: {
          campaign: string
          created_at: string
          error: string | null
          id: string
          lead_id: string
          message_id: string | null
          phone: string
          segment: string
          sent_by: string | null
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          campaign: string
          created_at?: string
          error?: string | null
          id?: string
          lead_id: string
          message_id?: string | null
          phone: string
          segment: string
          sent_by?: string | null
          status?: string
          template_name: string
        }
        Update: {
          campaign?: string
          created_at?: string
          error?: string | null
          id?: string
          lead_id?: string
          message_id?: string | null
          phone?: string
          segment?: string
          sent_by?: string | null
          status?: string
          template_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_campaign_sends_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_lead_followups: {
        Row: {
          attempt_count: number
          claimed_at: string | null
          created_at: string
          due_at: string
          expires_at: string
          id: string
          last_error: string | null
          lead_id: string
          next_attempt_at: string
          provider_message_id: string | null
          recipient_phone: string
          sent_at: string | null
          stage: string
          status: string
          template_language: string
          template_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          claimed_at?: string | null
          created_at?: string
          due_at?: string
          expires_at: string
          id?: string
          last_error?: string | null
          lead_id: string
          next_attempt_at?: string
          provider_message_id?: string | null
          recipient_phone: string
          sent_at?: string | null
          stage: string
          status?: string
          template_language?: string
          template_name: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          claimed_at?: string | null
          created_at?: string
          due_at?: string
          expires_at?: string
          id?: string
          last_error?: string | null
          lead_id?: string
          next_attempt_at?: string
          provider_message_id?: string | null
          recipient_phone?: string
          sent_at?: string | null
          stage?: string
          status?: string
          template_language?: string
          template_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_lead_followups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          body: string | null
          contact_name: string | null
          contact_phone: string
          created_at: string
          delivered_at: string | null
          direction: string
          error: Json | null
          failed_at: string | null
          id: string
          media_id: string | null
          media_mime: string | null
          provider_timestamp: string | null
          read_at: string | null
          sent_at: string | null
          sent_by: string | null
          status: string
          template_name: string | null
          type: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          contact_name?: string | null
          contact_phone: string
          created_at?: string
          delivered_at?: string | null
          direction: string
          error?: Json | null
          failed_at?: string | null
          id?: string
          media_id?: string | null
          media_mime?: string | null
          provider_timestamp?: string | null
          read_at?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          template_name?: string | null
          type?: string
          wa_message_id?: string | null
        }
        Update: {
          body?: string | null
          contact_name?: string | null
          contact_phone?: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          error?: Json | null
          failed_at?: string | null
          id?: string
          media_id?: string | null
          media_mime?: string | null
          provider_timestamp?: string | null
          read_at?: string | null
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          template_name?: string | null
          type?: string
          wa_message_id?: string | null
        }
        Relationships: []
      }
      whatsapp_status_pending: {
        Row: {
          created_at: string
          delivery_id: string
          errors: Json | null
          id: string
          provider_timestamp: string | null
          status: string
          wa_message_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_id: string
          errors?: Json | null
          id?: string
          provider_timestamp?: string | null
          status: string
          wa_message_id: string
        }
        Update: {
          created_at?: string
          delivery_id?: string
          errors?: Json | null
          id?: string
          provider_timestamp?: string | null
          status?: string
          wa_message_id?: string
        }
        Relationships: []
      }
      whatsapp_webhook_events: {
        Row: {
          attempts: number
          delivery_id: string
          event: string
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          delivery_id: string
          event: string
          id?: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Update: {
          attempts?: number
          delivery_id?: string
          event?: string
          id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_contractor_terms: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      admin_conversion_funnel: { Args: { _days?: number }; Returns: Json }
      admin_dashboard_metrics: { Args: { _days?: number }; Returns: Json }
      admin_field_rep_activity: {
        Args: { _code: string; _days?: number }
        Returns: Json
      }
      admin_field_rep_summary: {
        Args: { _days?: number }
        Returns: {
          area: string
          bootcamp_signups: number
          code: string
          commission: number
          created_at: string
          id: string
          leads: number
          name: string
          notes: string
          owed: number
          paid_enrolments: number
          paid_out: number
          phone: string
          received: number
          status: string
        }[]
      }
      admin_list_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          created_at: string
          currency: string
          discount_amount: number
          earned_at: string
          id: string
          paid_out_at: string
          plan_name: string
          referred_faculty_id: string
          referred_name: string
          referrer_email: string
          referrer_faculty_id: string
          referrer_name: string
          referrer_phone: string
          reward_amount: number
          status: string
        }[]
      }
      admin_mark_referral_paid: { Args: { _id: string }; Returns: undefined }
      admin_needs_you_today: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_scheduled_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          edge_function: string
          jobname: string
          last_message: string
          last_started_at: string
          last_status: string
          schedule: string
        }[]
      }
      app_accept_rules: { Args: Record<PropertyKey, never>; Returns: undefined }
      app_admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      app_backfill_history: { Args: { p_limit?: number }; Returns: Json }
      app_backup_chunk: {
        Args: {
          p_limit: number
          p_nonce: string
          p_offset: number
          p_run: number
          p_table: string
        }
        Returns: Json
      }
      app_backup_finish: {
        Args: { p_nonce: string; p_run: number; p_summary: Json }
        Returns: undefined
      }
      app_backup_skip: { Args: { p_table: string }; Returns: boolean }
      app_backup_start: { Args: Record<PropertyKey, never>; Returns: number }
      app_backup_tables: {
        Args: { p_nonce: string; p_run: number }
        Returns: Json
      }
      app_backup_valid: {
        Args: { p_nonce: string; p_run: number }
        Returns: boolean
      }
      app_block_user: {
        Args: { p_block?: boolean; p_user: string }
        Returns: undefined
      }
      app_can_post: { Args: { p_conv: string }; Returns: boolean }
      app_channel_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          description: string
          emoji: string
          id: string
          joined: boolean
          last_message_at: string
          members: number
          slug: string
          title: string
          topic: string
        }[]
      }
      app_chat_delivered_state: { Args: { p_conv: string }; Returns: string }
      app_chat_folder: { Args: { p_name: string }; Returns: string }
      app_chat_members: {
        Args: { p_conv: string; p_query?: string }
        Returns: {
          is_staff: boolean
          last_seen_at: string
          name: string
          role: string
          status_emoji: string
          status_text: string
          user_id: string
        }[]
      }
      app_chat_messages: {
        Args: { p_before?: string; p_conv: string; p_limit?: number }
        Returns: {
          attachments: Json
          body: string
          body_auto: boolean
          created_at: string
          deleted: boolean
          edited_at: string
          hidden: boolean
          id: string
          last_reply_at: string
          mentions: string[]
          pinned: boolean
          reactions: Json
          reply_count: number
          reply_preview: Json
          reply_to: string
          saved: boolean
          sender_id: string
          sender_is_staff: boolean
          sender_name: string
          source: string
          thread_root: string
        }[]
      }
      app_chat_messages_x: {
        Args: {
          p_before: string
          p_conv: string
          p_limit: number
          p_thread: string
        }
        Returns: {
          attachments: Json
          body: string
          body_auto: boolean
          created_at: string
          deleted: boolean
          edited_at: string
          hidden: boolean
          id: string
          last_reply_at: string
          mentions: string[]
          pinned: boolean
          reactions: Json
          reply_count: number
          reply_preview: Json
          reply_to: string
          saved: boolean
          sender_id: string
          sender_is_staff: boolean
          sender_name: string
          source: string
          thread_root: string
        }[]
      }
      app_chat_read_state: { Args: { p_conv: string }; Returns: string }
      app_create_channel: {
        Args: {
          p_audience: string
          p_description: string
          p_staff_only: boolean
          p_title: string
        }
        Returns: string
      }
      app_create_project_chat: {
        Args: {
          p_business_user: string
          p_description?: string
          p_manager: string
          p_title: string
        }
        Returns: string
      }
      app_delete_message: { Args: { p_id: string }; Returns: undefined }
      app_delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      app_desk_inbox_token: {
        Args: { p_desks?: string[]; p_limit?: number; p_token: string }
        Returns: Json
      }
      app_desk_label: { Args: { p_desk: string }; Returns: string }
      app_desk_reply_token: {
        Args: {
          p_body: string
          p_conv: string
          p_label?: string
          p_token: string
        }
        Returns: string
      }
      app_desks_for: { Args: { p_user: string }; Returns: string[] }
      app_dismiss_report: { Args: { p_id: string }; Returns: undefined }
      app_edit_message: {
        Args: { p_body: string; p_id: string }
        Returns: undefined
      }
      app_email_for_signin_id: { Args: { p_id: string }; Returns: string }
      app_ensure_claim_chat: { Args: { p_claim: string }; Returns: string }
      app_ensure_desk: {
        Args: { p_desk: string; p_user: string }
        Returns: string
      }
      app_fill_channel: { Args: { p_conv: string }; Returns: number }
      app_find_people: {
        Args: { p_query: string }
        Returns: {
          audiences: string[]
          email: string
          name: string
          user_id: string
        }[]
      }
      app_hide_message: {
        Args: { p_hide?: boolean; p_id: string; p_reason: string }
        Returns: undefined
      }
      app_import_history: { Args: { p_rows: Json }; Returns: Json }
      app_import_history_token: {
        Args: { p_rows: Json; p_token: string }
        Returns: Json
      }
      app_is_banned: { Args: { p_user: string }; Returns: boolean }
      app_is_member: { Args: { p_conv: string }; Returns: boolean }
      app_is_moderator: { Args: { p_conv: string }; Returns: boolean }
      app_join_channel: {
        Args: { p_conv: string; p_join?: boolean }
        Returns: boolean
      }
      app_join_my_channels: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      app_log_activity: { Args: { p_kind: string }; Returns: undefined }
      app_mark_read: { Args: { p_conv: string }; Returns: undefined }
      app_mark_thread_read: { Args: { p_root: string }; Returns: undefined }
      app_mirror_slack_rows: { Args: { p_rows: Json }; Returns: Json }
      app_my_audiences: { Args: Record<PropertyKey, never>; Returns: string[] }
      app_my_briefs: {
        Args: Record<PropertyKey, never>
        Returns: {
          company: string
          created_at: string
          id: string
          my_comment: string
          my_rating: number
          paid_at: string
          pay_link_url: string
          project_title: string
          quote_amount: number
          quote_note: string
          status: string
        }[]
      }
      app_my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          can_post: boolean
          claim_id: string
          description: string
          desk: string
          emoji: string
          id: string
          kind: string
          last_message_at: string
          last_message_preview: string
          muted: boolean
          my_role: string
          slug: string
          staff_only_posting: boolean
          title: string
          topic: string
          unread: number
        }[]
      }
      app_my_mentions: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          chat_title: string
          conversation_id: string
          created_at: string
          message_id: string
          sender_name: string
          thread_root: string
        }[]
      }
      app_my_notify_prefs: { Args: Record<PropertyKey, never>; Returns: Json }
      app_my_saved: {
        Args: Record<PropertyKey, never>
        Returns: {
          attachments: Json
          body: string
          chat_title: string
          conversation_id: string
          created_at: string
          message_id: string
          remind_at: string
          saved_at: string
          sender_name: string
        }[]
      }
      app_my_settings: { Args: Record<PropertyKey, never>; Returns: Json }
      app_my_streak: { Args: Record<PropertyKey, never>; Returns: Json }
      app_my_threads: {
        Args: Record<PropertyKey, never>
        Returns: {
          chat_title: string
          conversation_id: string
          last_reply_at: string
          reply_count: number
          root_body: string
          root_id: string
          unread: boolean
        }[]
      }
      app_new_members_id: { Args: Record<PropertyKey, never>; Returns: string }
      app_new_members_post: {
        Args: { p_at?: string; p_event: string; p_user: string }
        Returns: string
      }
      app_new_members_sync: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      app_nonce: { Args: Record<PropertyKey, never>; Returns: string }
      app_notify: {
        Args: {
          p_audience: string
          p_body: string
          p_link: string
          p_title: string
          p_user: string
        }
        Returns: number
      }
      app_notify_category: { Args: { p_kind: string }; Returns: string }
      app_open_desk: { Args: { p_desk: string }; Returns: string }
      app_open_my_desks: { Args: Record<PropertyKey, never>; Returns: number }
      app_open_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          conversation_id: string
          hidden: boolean
          message_id: string
          reason: string
          report_id: string
          reported_at: string
          reporter_name: string
          sender_id: string
          sender_name: string
        }[]
      }
      app_open_support: { Args: Record<PropertyKey, never>; Returns: string }
      app_phone_key: { Args: { p: string }; Returns: string }
      app_pin_message: {
        Args: { p_id: string; p_pin?: boolean }
        Returns: undefined
      }
      app_pinned_messages: {
        Args: { p_conv: string }
        Returns: {
          attachments: Json
          body: string
          body_auto: boolean
          created_at: string
          id: string
          sender_name: string
        }[]
      }
      app_post_system: {
        Args: {
          p_at?: string
          p_body: string
          p_conv: string
          p_label?: string
          p_ref?: string
          p_sender?: string
          p_source?: string
        }
        Returns: string
      }
      app_push_allowed: {
        Args: { p_at?: string; p_kind: string; p_user: string }
        Returns: boolean
      }
      app_push_claim: { Args: { p_id: number; p_nonce: string }; Returns: Json }
      app_push_done: {
        Args: {
          p_bad_tokens: string[]
          p_id: number
          p_nonce: string
          p_sent: number
        }
        Returns: undefined
      }
      app_rate_order: {
        Args: { p_brief: string; p_comment: string; p_rating: number }
        Returns: undefined
      }
      app_react: { Args: { p_emoji: string; p_id: string }; Returns: boolean }
      app_review_tick: { Args: Record<PropertyKey, never>; Returns: number }
      app_save_message: {
        Args: { p_id: string; p_remind_at?: string; p_save?: boolean }
        Returns: boolean
      }
      app_search_messages: {
        Args: { p_conv?: string; p_query: string }
        Returns: {
          body: string
          conversation_id: string
          conversation_title: string
          created_at: string
          id: string
          sender_name: string
        }[]
      }
      app_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
      app_send_save_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      app_set_ban: {
        Args: {
          p_ban?: boolean
          p_hours: number
          p_reason: string
          p_user: string
        }
        Returns: undefined
      }
      app_set_channel_topic: {
        Args: { p_conv: string; p_topic: string }
        Returns: undefined
      }
      app_set_data_consent: { Args: { p_on: boolean }; Returns: undefined }
      app_set_member_chats: { Args: { p_on: boolean }; Returns: undefined }
      app_set_notify_prefs: {
        Args: {
          p_muted: string[]
          p_quiet_from: number
          p_quiet_to: number
          p_utc_offset_min: number
        }
        Returns: undefined
      }
      app_set_staff_desk: {
        Args: { p_desk: string; p_on: boolean; p_user: string }
        Returns: undefined
      }
      app_set_status: {
        Args: {
          p_clear_at?: string
          p_dnd_until?: string
          p_emoji: string
          p_text: string
        }
        Returns: undefined
      }
      app_slack_decode: { Args: { p: string }; Returns: string }
      app_slack_files_pending: {
        Args: { p_limit?: number }
        Returns: {
          attachments: Json
          conversation_id: string
          id: string
        }[]
      }
      app_slack_import_channel: { Args: { p: Json }; Returns: string }
      app_slack_import_dm: { Args: { p: Json }; Returns: string }
      app_slack_import_dm_base: { Args: { p: Json }; Returns: string }
      app_slack_import_messages: {
        Args: { p_conv: string; p_rows: Json }
        Returns: Json
      }
      app_slack_import_people: { Args: { p_rows: Json }; Returns: number }
      app_slack_link_people: { Args: { p_only?: string }; Returns: number }
      app_slack_merge_attachments: {
        Args: { p_new: Json; p_old: Json }
        Returns: Json
      }
      app_staff_desk_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          desk: string
          name: string
          user_id: string
        }[]
      }
      app_staff_join: { Args: { p_conv: string }; Returns: undefined }
      app_staff_open_desk: {
        Args: { p_desk: string; p_user: string }
        Returns: string
      }
      app_start_direct: { Args: { p_user: string }; Returns: string }
      app_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          name: string
          role: string
          user_id: string
        }[]
      }
      app_thread_messages: {
        Args: { p_root: string }
        Returns: {
          attachments: Json
          body: string
          body_auto: boolean
          created_at: string
          deleted: boolean
          edited_at: string
          hidden: boolean
          id: string
          last_reply_at: string
          mentions: string[]
          pinned: boolean
          reactions: Json
          reply_count: number
          reply_preview: Json
          reply_to: string
          saved: boolean
          sender_id: string
          sender_is_staff: boolean
          sender_name: string
          source: string
          thread_root: string
        }[]
      }
      app_token_desks: { Args: { p_token: string }; Returns: string[] }
      app_user_audiences: { Args: { p_user: string }; Returns: string[] }
      app_weekly_pay_note: { Args: Record<PropertyKey, never>; Returns: number }
      app_weekly_work_check: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      app_work_admins: { Args: Record<PropertyKey, never>; Returns: Json }
      app_work_api_direct: {
        Args: { p_sender: string; p_user: string }
        Returns: string
      }
      app_work_api_find_user: {
        Args: { p_email: string }
        Returns: {
          email: string
          name: string
          user_id: string
        }[]
      }
      app_work_author: {
        Args: {
          p_desk: string
          p_label: string
          p_sender: string
          p_slack: string
        }
        Returns: Json
      }
      app_work_catch_up: {
        Args: { p_limit?: number }
        Returns: {
          conversation_id: string
          is_private: boolean
          kind: string
          last_read_at: string
          messages: Json
          name: string
          unread: number
        }[]
      }
      app_work_channel: { Args: { p_conv: string }; Returns: Json }
      app_work_channel_members: {
        Args: {
          p_conv: string
          p_limit?: number
          p_offset?: number
          p_search?: string
        }
        Returns: {
          avatar: string
          has_account: boolean
          name: string
          role: string
          slack_user_id: string
          title: string
          user_id: string
        }[]
      }
      app_work_home_counts: { Args: Record<PropertyKey, never>; Returns: Json }
      app_work_import_slack_dm: {
        Args: { p_dm: Json; p_rows: Json }
        Returns: Json
      }
      app_work_member_name: { Args: { p_user: string }; Returns: string }
      app_work_merge_desk_chats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      app_work_merge_duplicate_dms: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      app_work_messages: {
        Args: {
          p_before?: string
          p_conv: string
          p_limit?: number
          p_thread?: string
        }
        Returns: {
          also_in_channel: boolean
          attachments: Json
          author: Json
          body: string
          created_at: string
          deleted: boolean
          edited_at: string
          id: string
          last_reply_at: string
          mentions: string[]
          pinned: boolean
          reactions: Json
          reply_count: number
          reply_people: Json
          saved: boolean
          slack_reactions: Json
          source: string
          thread_root: string
        }[]
      }
      app_work_my_roles: { Args: Record<PropertyKey, never>; Returns: Json }
      app_work_name: { Args: { p_user: string }; Returns: string }
      app_work_name_key: { Args: { p: string }; Returns: string }
      app_work_notify: { Args: { p_conv?: string }; Returns: Json }
      app_work_owner_id: { Args: Record<PropertyKey, never>; Returns: string }
      app_work_people: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          avatar: string
          dm_id: string
          email: string
          joined: boolean
          name: string
          slack_user_id: string
          user_id: string
        }[]
      }
      app_work_person: {
        Args: { p_slack?: string; p_user?: string }
        Returns: {
          avatar: string
          dm_id: string
          email: string
          full_name: string
          is_staff: boolean
          name: string
          name_set: boolean
          on_work: boolean
          slack_user_id: string
          title: string
          user_id: string
        }[]
      }
      app_work_search: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          author: Json
          body: string
          chat_name: string
          conversation_id: string
          created_at: string
          message_id: string
          thread_root: string
        }[]
      }
      app_work_set_admin: {
        Args: { p_email: string; p_on: boolean }
        Returns: Json
      }
      app_work_set_chat_notify: {
        Args: { p_conv: string; p_level: string }
        Returns: string
      }
      app_work_set_name: { Args: { p_name: string }; Returns: string }
      app_work_set_notify_level: { Args: { p_level: string }; Returns: string }
      app_work_set_presence: {
        Args: {
          p_away?: boolean
          p_clear_pause?: boolean
          p_pause_until?: string
        }
        Returns: undefined
      }
      app_work_set_read: {
        Args: { p_conv: string; p_from_message?: string; p_read?: boolean }
        Returns: undefined
      }
      app_work_set_roles: {
        Args: { p_business_role?: string; p_roles: string[] }
        Returns: Json
      }
      app_work_sidebar: {
        Args: Record<PropertyKey, never>
        Returns: {
          can_post: boolean
          desk: string
          id: string
          is_private: boolean
          kind: string
          last_message_at: string
          last_message_preview: string
          mentions: number
          muted: boolean
          name: string
          topic: string
          unread: number
        }[]
      }
      approve_talent: { Args: { _talent_id: string }; Returns: string }
      archive_silent_leads: { Args: { _days?: number }; Returns: number }
      archive_stale_listings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      assign_my_faculty_id: {
        Args: { _department: string; _learning_mode: string }
        Returns: string
      }
      auto_convert_student_leads: {
        Args: {
          _before?: string
          _enrollment_id: string
          _faculty_id: string
          _plan_name: string
        }
        Returns: number
      }
      blog_like_counts: {
        Args: { _slugs?: string[] }
        Returns: {
          likes: number
          post_slug: string
        }[]
      }
      blog_visitor_liked: {
        Args: { _slug: string; _visitor_id: string }
        Returns: boolean
      }
      business_phone_key: { Args: { p: string }; Returns: string }
      check_referral_code: {
        Args: { _code: string; _user_id: string }
        Returns: Json
      }
      claim_anon_ai_chat: {
        Args: { _ip_hash: string; _per_network: number; _site_daily: number }
        Returns: boolean
      }
      claim_my_talent_profile: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      claim_talent_faculty_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      claim_task: { Args: { p_task_id: string }; Returns: string }
      claim_user_ai_chat: {
        Args: { _daily: number; _user_id: string }
        Returns: boolean
      }
      claim_whatsapp_lead_followups: {
        Args: { p_approved_template_names: string[]; p_limit: number }
        Returns: {
          attempt_count: number
          id: string
          lead_created_at: string
          lead_id: string
          lead_interest: string
          lead_name: string
          recipient_phone: string
          stage: string
          template_language: string
          template_name: string
        }[]
      }
      class_day_ok: { Args: { _day: string; _level: string }; Returns: boolean }
      complete_whatsapp_lead_followup: {
        Args: {
          p_id: string
          p_provider_message_id: string
          p_sent_at?: string
        }
        Returns: boolean
      }
      ensure_course_lectures: {
        Args: { course_uuid: string }
        Returns: undefined
      }
      field_rep_activity: {
        Args: { _code: string; _days?: number }
        Returns: Json
      }
      field_rep_summary: {
        Args: { _days?: number }
        Returns: {
          area: string
          bootcamp_signups: number
          code: string
          commission: number
          created_at: string
          id: string
          leads: number
          name: string
          notes: string
          owed: number
          paid_enrolments: number
          paid_out: number
          phone: string
          received: number
          status: string
        }[]
      }
      generate_faculty_id: {
        Args: {
          cohort_mo: number
          cohort_yr: number
          dept_name: string
          learn_mode: string
        }
        Returns: string
      }
      get_department_code: { Args: { dept: string }; Returns: string }
      get_my_ambassador_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_business_signups: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_referral: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_talent_invites: { Args: Record<PropertyKey, never>; Returns: Json }
      get_project_group_url: { Args: { _role_id: string }; Returns: string }
      get_project_workspace: {
        Args: { _role_id: string }
        Returns: {
          drive_url: string
          project_brief: string
          role_id: string
          slack_channel_url: string
          task_board_url: string
          whatsapp_group_url: string
        }[]
      }
      get_public_talent: {
        Args: { profile_id: string }
        Returns: {
          availability: string
          bio: string
          certifications: Json
          city: string
          country: string
          education: Json
          experiences: Json
          faculty_id: string
          full_name: string
          github_url: string
          headline: string
          hours_per_week: number
          id: string
          is_client_interested: boolean
          is_matched: boolean
          is_vetted: boolean
          is_working: boolean
          languages: string[]
          linkedin_url: string
          portfolio_url: string
          profile_strength: number
          skill_details: Json
          skills: string[]
          tools: string[]
          work_mode: string
          years_experience: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_referral_eligible: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      is_student_faculty_id: { Args: { _fid: string }; Returns: boolean }
      issue_talent_faculty_id: { Args: { _talent_id: string }; Returns: string }
      ladder_rank: { Args: { p_step: string }; Returns: number }
      lead_email_key: {
        Args: { _contact: string; _email: string }
        Returns: string
      }
      lead_phone_key: { Args: { _phone: string }; Returns: string }
      list_public_talent: {
        Args: Record<PropertyKey, never>
        Returns: {
          availability: string
          city: string
          country: string
          created_at: string
          faculty_id: string
          full_name: string
          headline: string
          hours_per_week: number
          id: string
          is_client_interested: boolean
          is_matched: boolean
          is_vetted: boolean
          is_working: boolean
          profile_strength: number
          skills: string[]
          tools: string[]
          work_mode: string
          years_experience: number
        }[]
      }
      log_admin_action: {
        Args: {
          _action: string
          _details: Json
          _faculty_id: string
          _subject: string
          _target_id: string
          _target_table: string
        }
        Returns: undefined
      }
      mark_stale_whatsapp_lead_followups_unresolved: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      my_contractor_progress: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      needs_you_today_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      next_faculty_id: {
        Args: {
          cohort_mo: number
          cohort_yr: number
          dept_name: string
          learn_mode: string
        }
        Returns: string
      }
      normalize_whatsapp_lead_phone: {
        Args: { raw_phone: string }
        Returns: string
      }
      process_whatsapp_lead_inbound: {
        Args: {
          inbound_message: string
          inbound_phone: string
          provider_received_at?: string
        }
        Returns: number
      }
      public_leaderboard_live: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_weeks: string[]
          city: string
          family: string
          first_name: string
          last_active: string
          month_tasks: number
          step: string
          tasks: number
        }[]
      }
      rate_task_fit: {
        Args: { p_claim: string; p_score: number }
        Returns: undefined
      }
      record_my_faculty_id: {
        Args: { _department: string; _old_id: string }
        Returns: string
      }
      record_task_submission: {
        Args: {
          p_claim: string
          p_client: string
          p_files: Json
          p_links: string[]
          p_logged_by: string
          p_message_ids: string[]
          p_note: string
          p_source: string
          p_user: string
        }
        Returns: Json
      }
      referral_code_exists: { Args: { _code: string }; Returns: boolean }
      refresh_class_schedule: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      request_talent_intro: {
        Args: {
          _message?: string
          _profile_id: string
          _requester_contact: string
          _requester_name: string
          _requester_org?: string
          _source?: string
        }
        Returns: string
      }
      resolve_whatsapp_lead_followup: {
        Args: {
          p_error?: string
          p_id: string
          p_retry_after_seconds?: number
          p_status: string
        }
        Returns: boolean
      }
      review_family: { Args: { p_task: string }; Returns: string }
      seed_all_course_lectures: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      set_my_task_family: { Args: { p_family: string }; Returns: undefined }
      set_whatsapp_auto_answer: {
        Args: { _enabled: boolean }
        Returns: undefined
      }
      student_timetable: {
        Args: { _faculty_id: string }
        Returns: {
          class_number: number
          course_id: string
          course_name: string
          description: string
          duration_minutes: number
          lecture_id: string
          scheduled_at: string
          title: string
        }[]
      }
      submit_task_work: {
        Args: { p_claim: string; p_note: string; p_url: string }
        Returns: undefined
      }
      talent_ambassador_code: { Args: { p_id: string }; Returns: string }
      talent_submission_bump: { Args: { p_highest: number }; Returns: number }
      verify_certificate: {
        Args: { cert_number: string }
        Returns: {
          certificate_number: string
          certificate_type: string
          course_name: string
          date_issued: string
          issued_at: string
          issued_by: string
          revoked: boolean
          student_name: string
        }[]
      }
      whatsapp_chats_waiting: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "recruiter" | "user"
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
      app_role: ["admin", "recruiter", "user"],
    },
  },
} as const
