// Generated to match supabase/schema.sql exactly.
// Regenerate with: npx supabase gen types typescript --local

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          avatar_url: string | null;
          points: number;
          reports_count: number;
          verified_count: number;
          created_at: string;
          is_admin: boolean;
        };
        Insert: {
          id: string;
          username: string;
          avatar_url?: string | null;
          points?: number;
          reports_count?: number;
          verified_count?: number;
          created_at?: string;
          is_admin?: boolean;
        };
        Update: {
          id?: string;
          username?: string;
          avatar_url?: string | null;
          points?: number;
          reports_count?: number;
          verified_count?: number;
          created_at?: string;
          is_admin?: boolean;
        };
        Relationships: [];
      };
      issues: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          category: string;
          severity: 'low' | 'medium' | 'high' | 'critical';
          status: 'open' | 'in_progress' | 'resolved';
          lat: number;
          lng: number;
          address: string | null;
          image_url: string | null;
          ai_analysis: Json | null;
          upvotes: number;
          volunteer_count: number;
          signatures: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          category: string;
          severity: 'low' | 'medium' | 'high' | 'critical';
          status?: 'open' | 'in_progress' | 'resolved';
          lat: number;
          lng: number;
          address?: string | null;
          image_url?: string | null;
          ai_analysis?: Json | null;
          upvotes?: number;
          volunteer_count?: number;
          signatures?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          category?: string;
          severity?: 'low' | 'medium' | 'high' | 'critical';
          status?: 'open' | 'in_progress' | 'resolved';
          lat?: number;
          lng?: number;
          address?: string | null;
          image_url?: string | null;
          ai_analysis?: Json | null;
          upvotes?: number;
          volunteer_count?: number;
          signatures?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "issues_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      issue_votes: {
        Row: {
          id: string;
          issue_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          issue_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          issue_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "issue_votes_issue_id_fkey";
            columns: ["issue_id"];
            isOneToOne: false;
            referencedRelation: "issues";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "issue_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      comments: {
        Row: {
          id: string;
          issue_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          issue_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          issue_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_issue_id_fkey";
            columns: ["issue_id"];
            isOneToOne: false;
            referencedRelation: "issues";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      volunteers: {
        Row: {
          id: string;
          issue_id: string;
          user_id: string;
          message: string | null;
          skill: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          issue_id: string;
          user_id: string;
          message?: string | null;
          skill: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          issue_id?: string;
          user_id?: string;
          message?: string | null;
          skill?: string;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      issue_signatures: {
        Row: {
          id: string;
          issue_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          issue_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          issue_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      increment_points: {
        Args: { p_user_id: string; amount: number };
        Returns: void;
      };
      increment_issue_upvotes: {
        Args: { p_issue_id: string };
        Returns: void;
      };
    };
    Enums: Record<string, never>;
  };
}
