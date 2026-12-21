export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  content: {
    Tables: {
      bible_books: {
        Row: {
          book_code: string;
          canonical_order: number;
          chapter_count: number;
          created_at: string;
          id: string;
          name: string;
          short_name: string | null;
          translation_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          canonical_order: number;
          chapter_count: number;
          created_at?: string;
          id?: string;
          name: string;
          short_name?: string | null;
          translation_id: string;
          updated_at?: string;
        };
        Update: {
          book_code?: string;
          canonical_order?: number;
          chapter_count?: number;
          created_at?: string;
          id?: string;
          name?: string;
          short_name?: string | null;
          translation_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bible_books_book_code_fkey';
            columns: ['book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
          {
            foreignKeyName: 'bible_books_translation_id_fkey';
            columns: ['translation_id'];
            isOneToOne: false;
            referencedRelation: 'bible_translations';
            referencedColumns: ['id'];
          },
        ];
      };
      bible_chapters: {
        Row: {
          book_id: string;
          chapter: number;
          created_at: string;
          id: string;
          superscription: string | null;
          updated_at: string;
          verse_count: number;
        };
        ComputedFields: never;
        Insert: {
          book_id: string;
          chapter: number;
          created_at?: string;
          id?: string;
          superscription?: string | null;
          updated_at?: string;
          verse_count: number;
        };
        Update: {
          book_id?: string;
          chapter?: number;
          created_at?: string;
          id?: string;
          superscription?: string | null;
          updated_at?: string;
          verse_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'bible_chapters_book_id_fkey';
            columns: ['book_id'];
            isOneToOne: false;
            referencedRelation: 'bible_books';
            referencedColumns: ['id'];
          },
        ];
      };
      bible_translations: {
        Row: {
          canon: string;
          code: string;
          created_at: string;
          excluded_countries: string[];
          id: string;
          imported_at: string | null;
          is_active: boolean;
          language: string;
          license_id: string;
          name: string;
          sort_order: number;
          source_edition: string | null;
          source_sha256: string | null;
          source_url: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          canon: string;
          code: string;
          created_at?: string;
          excluded_countries?: string[];
          id?: string;
          imported_at?: string | null;
          is_active?: boolean;
          language?: string;
          license_id: string;
          name: string;
          sort_order?: number;
          source_edition?: string | null;
          source_sha256?: string | null;
          source_url: string;
          updated_at?: string;
        };
        Update: {
          canon?: string;
          code?: string;
          created_at?: string;
          excluded_countries?: string[];
          id?: string;
          imported_at?: string | null;
          is_active?: boolean;
          language?: string;
          license_id?: string;
          name?: string;
          sort_order?: number;
          source_edition?: string | null;
          source_sha256?: string | null;
          source_url?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bible_translations_license_id_fkey';
            columns: ['license_id'];
            isOneToOne: false;
            referencedRelation: 'content_licenses';
            referencedColumns: ['id'];
          },
        ];
      };
      bible_verse_mappings: {
        Row: {
          book_code: string;
          canonical_book_code: string;
          canonical_chapter: number;
          canonical_verse: number | null;
          chapter: number;
          created_at: string;
          id: string;
          mapping_type: string;
          notes: string | null;
          translation_id: string;
          updated_at: string;
          verse: number;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          canonical_book_code: string;
          canonical_chapter: number;
          canonical_verse?: number | null;
          chapter: number;
          created_at?: string;
          id?: string;
          mapping_type: string;
          notes?: string | null;
          translation_id: string;
          updated_at?: string;
          verse: number;
        };
        Update: {
          book_code?: string;
          canonical_book_code?: string;
          canonical_chapter?: number;
          canonical_verse?: number | null;
          chapter?: number;
          created_at?: string;
          id?: string;
          mapping_type?: string;
          notes?: string | null;
          translation_id?: string;
          updated_at?: string;
          verse?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'bible_verse_mappings_book_code_fkey';
            columns: ['book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
          {
            foreignKeyName: 'bible_verse_mappings_canonical_book_code_fkey';
            columns: ['canonical_book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
          {
            foreignKeyName: 'bible_verse_mappings_translation_id_fkey';
            columns: ['translation_id'];
            isOneToOne: false;
            referencedRelation: 'bible_translations';
            referencedColumns: ['id'];
          },
        ];
      };
      bible_verses: {
        Row: {
          book_code: string;
          chapter: number;
          chapter_id: string;
          created_at: string;
          heading_before: string | null;
          id: string;
          paragraph_start: boolean;
          poetry_level: number;
          search_vector: unknown;
          spans: NonNullable<Json>;
          text: string;
          translation_id: string;
          updated_at: string;
          verse: number;
          verse_end: number | null;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          chapter: number;
          chapter_id: string;
          created_at?: string;
          heading_before?: string | null;
          id?: string;
          paragraph_start?: boolean;
          poetry_level?: number;
          search_vector?: never;
          spans?: NonNullable<Json>;
          text: string;
          translation_id: string;
          updated_at?: string;
          verse: number;
          verse_end?: number | null;
        };
        Update: {
          book_code?: string;
          chapter?: number;
          chapter_id?: string;
          created_at?: string;
          heading_before?: string | null;
          id?: string;
          paragraph_start?: boolean;
          poetry_level?: number;
          search_vector?: never;
          spans?: NonNullable<Json>;
          text?: string;
          translation_id?: string;
          updated_at?: string;
          verse?: number;
          verse_end?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'bible_verses_book_code_fkey';
            columns: ['book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
          {
            foreignKeyName: 'bible_verses_chapter_id_fkey';
            columns: ['chapter_id'];
            isOneToOne: false;
            referencedRelation: 'bible_chapters';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bible_verses_translation_id_fkey';
            columns: ['translation_id'];
            isOneToOne: false;
            referencedRelation: 'bible_translations';
            referencedColumns: ['id'];
          },
        ];
      };
      canonical_books: {
        Row: {
          book_code: string;
          canonical_order: number;
          created_at: string;
          id: string;
          is_deuterocanonical: boolean;
          name: string;
          testament: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          canonical_order: number;
          created_at?: string;
          id?: string;
          is_deuterocanonical: boolean;
          name: string;
          testament: string;
          updated_at?: string;
        };
        Update: {
          book_code?: string;
          canonical_order?: number;
          created_at?: string;
          id?: string;
          is_deuterocanonical?: boolean;
          name?: string;
          testament?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_licenses: {
        Row: {
          attribution: string | null;
          conditions: string | null;
          created_at: string;
          evidence_retrieved_at: string | null;
          evidence_sha256: string | null;
          id: string;
          license_name: string;
          license_url: string;
          notes: string | null;
          source_key: string;
          source_url: string;
          status: Database['content']['Enums']['license_status'];
          title: string;
          updated_at: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          attribution?: string | null;
          conditions?: string | null;
          created_at?: string;
          evidence_retrieved_at?: string | null;
          evidence_sha256?: string | null;
          id?: string;
          license_name: string;
          license_url: string;
          notes?: string | null;
          source_key: string;
          source_url: string;
          status?: Database['content']['Enums']['license_status'];
          title: string;
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          attribution?: string | null;
          conditions?: string | null;
          created_at?: string;
          evidence_retrieved_at?: string | null;
          evidence_sha256?: string | null;
          id?: string;
          license_name?: string;
          license_url?: string;
          notes?: string | null;
          source_key?: string;
          source_url?: string;
          status?: Database['content']['Enums']['license_status'];
          title?: string;
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [];
      };
      daily_texts: {
        Row: {
          created_at: string;
          day: string;
          devotional_body: string | null;
          devotional_passage: string | null;
          devotional_title: string | null;
          id: string;
          published_at: string | null;
          status: string;
          updated_at: string;
          verse_book: string | null;
          verse_chapter: number | null;
          verse_end: number | null;
          verse_start: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day: string;
          devotional_body?: string | null;
          devotional_passage?: string | null;
          devotional_title?: string | null;
          id?: string;
          published_at?: string | null;
          status?: string;
          updated_at?: string;
          verse_book?: string | null;
          verse_chapter?: number | null;
          verse_end?: number | null;
          verse_start?: number | null;
        };
        Update: {
          created_at?: string;
          day?: string;
          devotional_body?: string | null;
          devotional_passage?: string | null;
          devotional_title?: string | null;
          id?: string;
          published_at?: string | null;
          status?: string;
          updated_at?: string;
          verse_book?: string | null;
          verse_chapter?: number | null;
          verse_end?: number | null;
          verse_start?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'daily_texts_verse_book_fkey';
            columns: ['verse_book'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
        ];
      };
      song_cues: {
        Row: {
          book_code: string | null;
          chapter: number | null;
          created_at: string;
          id: string;
          line_index: number;
          line_text: string;
          song_id: string;
          starts_at_ms: number;
          updated_at: string;
          verse: number | null;
        };
        ComputedFields: never;
        Insert: {
          book_code?: string | null;
          chapter?: number | null;
          created_at?: string;
          id?: string;
          line_index: number;
          line_text: string;
          song_id: string;
          starts_at_ms: number;
          updated_at?: string;
          verse?: number | null;
        };
        Update: {
          book_code?: string | null;
          chapter?: number | null;
          created_at?: string;
          id?: string;
          line_index?: number;
          line_text?: string;
          song_id?: string;
          starts_at_ms?: number;
          updated_at?: string;
          verse?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'song_cues_song_id_fkey';
            columns: ['song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_cues_book_code_fkey';
            columns: ['book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
        ];
      };
      song_passages: {
        Row: {
          book_code: string;
          created_at: string;
          end_chapter: number;
          end_verse: number | null;
          id: string;
          song_id: string;
          start_chapter: number;
          start_verse: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          created_at?: string;
          end_chapter: number;
          end_verse?: number | null;
          id?: string;
          song_id: string;
          start_chapter: number;
          start_verse?: number | null;
          updated_at?: string;
        };
        Update: {
          book_code?: string;
          created_at?: string;
          end_chapter?: number;
          end_verse?: number | null;
          id?: string;
          song_id?: string;
          start_chapter?: number;
          start_verse?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'song_passages_song_id_fkey';
            columns: ['song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_passages_book_code_fkey';
            columns: ['book_code'];
            isOneToOne: false;
            referencedRelation: 'canonical_books';
            referencedColumns: ['book_code'];
          },
        ];
      };
      songs: {
        Row: {
          artist: string;
          audio_bytes: number | null;
          audio_key: string | null;
          created_at: string;
          duration_seconds: number | null;
          free_sample: boolean;
          id: string;
          illustration: string | null;
          licence: 'unverified' | 'verified';
          licence_source: string;
          licence_verified_at: string | null;
          licence_verified_by: string | null;
          lyrics: string;
          published_at: string | null;
          rights_holder: string;
          status: 'draft' | 'published';
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          artist: string;
          audio_bytes?: number | null;
          audio_key?: string | null;
          created_at?: string;
          duration_seconds?: number | null;
          free_sample?: boolean;
          id?: string;
          illustration?: string | null;
          licence?: 'unverified' | 'verified';
          licence_source: string;
          licence_verified_at?: string | null;
          licence_verified_by?: string | null;
          lyrics?: string;
          published_at?: string | null;
          rights_holder: string;
          status?: 'draft' | 'published';
          title: string;
          updated_at?: string;
        };
        Update: {
          artist?: string;
          audio_bytes?: number | null;
          audio_key?: string | null;
          created_at?: string;
          duration_seconds?: number | null;
          free_sample?: boolean;
          id?: string;
          illustration?: string | null;
          licence?: 'unverified' | 'verified';
          licence_source?: string;
          licence_verified_at?: string | null;
          licence_verified_by?: string | null;
          lyrics?: string;
          published_at?: string | null;
          rights_holder?: string;
          status?: 'draft' | 'published';
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      assert_license_verified: { Args: { p_license_id: string }; Returns: undefined };
      replace_daily_month: { Args: { p_month: string; p_rows: Json }; Returns: number };
    };
    Enums: {
      license_status: 'pending' | 'verified';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  ops: {
    Tables: {
      access_grants: {
        Row: {
          created_at: string;
          email: string;
          ends_on: string | null;
          granted_by: string | null;
          id: string;
          note: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          ends_on?: string | null;
          granted_by?: string | null;
          id?: string;
          note?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          ends_on?: string | null;
          granted_by?: string | null;
          id?: string;
          note?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      admins: {
        Row: {
          created_at: string;
          note: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          note?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          note?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      app_configuration: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_public: boolean;
          key: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_public?: boolean;
          key: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_public?: boolean;
          key?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      content_reviews: {
        Row: {
          comment: string | null;
          content_hash: string;
          created_at: string;
          decision: string;
          id: string;
          item_path: string;
          reviewer_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          content_hash: string;
          created_at?: string;
          decision: string;
          id?: string;
          item_path: string;
          reviewer_id?: string | null;
          updated_at?: string;
        };
        Update: {
          comment?: string | null;
          content_hash?: string;
          created_at?: string;
          decision?: string;
          id?: string;
          item_path?: string;
          reviewer_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      can_play_song: { Args: { p_song_id: string }; Returns: boolean };
      my_access: { Args: Record<PropertyKey, never>; Returns: Json };
      approved_reviews: {
        Args: Record<PropertyKey, never>;
        Returns: { item_path: string; content_hash: string; approved_on: string }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  private: {
    Tables: {
      bible_bookmarks: {
        Row: {
          book_code: string;
          chapter: number;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
          verse: number | null;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          chapter: number;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
          verse?: number | null;
        };
        Update: {
          book_code?: string;
          chapter?: number;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
          verse?: number | null;
        };
        Relationships: [];
      };
      bible_highlights: {
        Row: {
          book_code: string;
          chapter: number;
          color: string;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
          verse: number;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          chapter: number;
          color?: string;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
          verse: number;
        };
        Update: {
          book_code?: string;
          chapter?: number;
          color?: string;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
          verse?: number;
        };
        Relationships: [];
      };
      bible_notes: {
        Row: {
          body: string;
          book_code: string;
          chapter: number;
          created_at: string;
          end_verse: number;
          id: string;
          start_verse: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          book_code: string;
          chapter: number;
          created_at?: string;
          end_verse: number;
          id?: string;
          start_verse: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          book_code?: string;
          chapter?: number;
          created_at?: string;
          end_verse?: number;
          id?: string;
          start_verse?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      daily_unlocks: {
        Row: {
          created_at: string;
          id: string;
          item_id: string;
          item_kind: 'song' | 'study';
          unlock_date: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          item_id: string;
          item_kind: 'song' | 'study';
          unlock_date: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          item_id?: string;
          item_kind?: 'song' | 'study';
          unlock_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      entitlements: {
        Row: {
          created_at: string;
          expires_at: string;
          id: string;
          period: 'trial' | 'normal';
          product_id: string;
          store: 'app_store' | 'play_store' | 'test';
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at: string;
          id?: string;
          period: 'trial' | 'normal';
          product_id: string;
          store: 'app_store' | 'play_store' | 'test';
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string;
          id?: string;
          period?: 'trial' | 'normal';
          product_id?: string;
          store?: 'app_store' | 'play_store' | 'test';
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          body: string | null;
          client_id: string;
          created_at: string;
          entry_date: string;
          id: string;
          sealed: string | null;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          client_id: string;
          created_at?: string;
          entry_date?: string;
          id?: string;
          sealed?: string | null;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          client_id?: string;
          created_at?: string;
          entry_date?: string;
          id?: string;
          sealed?: string | null;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      journal_keys: {
        Row: {
          created_at: string;
          id: string;
          kdf_n: number;
          pass_salt: string;
          pass_wrapped: string;
          recovery_salt: string;
          recovery_wrapped: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kdf_n: number;
          pass_salt: string;
          pass_wrapped: string;
          recovery_salt: string;
          recovery_wrapped: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          kdf_n?: number;
          pass_salt?: string;
          pass_wrapped?: string;
          recovery_salt?: string;
          recovery_wrapped?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [];
      };
      journey_progress: {
        Row: {
          completed_on: string;
          created_at: string;
          day: number;
          id: string;
          journey: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_on: string;
          created_at?: string;
          day: number;
          id?: string;
          journey?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          completed_on?: string;
          created_at?: string;
          day?: number;
          id?: string;
          journey?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reading_progress: {
        Row: {
          book_code: string;
          chapter: number;
          completed_at: string | null;
          created_at: string;
          id: string;
          last_read_at: string;
          last_verse: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          book_code: string;
          chapter: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          last_read_at?: string;
          last_verse?: number | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          book_code?: string;
          chapter?: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          last_read_at?: string;
          last_verse?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_consents: {
        Row: {
          consent_type: string;
          created_at: string;
          document_version: string;
          granted: boolean;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consent_type: string;
          created_at?: string;
          document_version: string;
          granted: boolean;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          consent_type?: string;
          created_at?: string;
          document_version?: string;
          granted?: boolean;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_lists: {
        Row: {
          created_at: string;
          id: string;
          items: Json;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          items?: Json;
          name: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          items?: Json;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          created_at: string;
          locale: string;
          reading_font_size: number;
          theme: string;
          translation_code: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          locale?: string;
          reading_font_size?: number;
          theme?: string;
          translation_code?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          locale?: string;
          reading_font_size?: number;
          theme?: string;
          translation_code?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json };
      unlock_today: {
        Args: { p_date: string; p_kind: 'song' | 'study'; p_item_id: string };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'content'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  content: {
    Enums: {
      license_status: ['pending', 'verified'],
    },
  },
  ops: {
    Enums: {},
  },
  private: {
    Enums: {},
  },
} as const;
