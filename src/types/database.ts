export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      weddings: {
        Row: {
          id: string
          title: string
          event_date: string | null
          location: string | null
          target_budget_cents: number | null
          guest_target: number
          timezone: string
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          event_date?: string | null
          location?: string | null
          target_budget_cents?: number | null
          guest_target?: number
          timezone?: string
          settings?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          title?: string
          event_date?: string | null
          location?: string | null
          target_budget_cents?: number | null
          guest_target?: number
          timezone?: string
          settings?: Json
          created_at?: string
          updated_at?: string
        }
      }

      wedding_members: {
        Row: {
          id: string
          wedding_id: string
          user_id: string
          role: 'admin' | 'member'
          display_name: string
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          user_id: string
          role?: 'admin' | 'member'
          display_name: string
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          user_id?: string
          role?: 'admin' | 'member'
          display_name?: string
          created_at?: string
        }
      }

      vendors: {
        Row: {
          id: string
          wedding_id: string
          category: string
          name: string
          contact: string | null
          website: string | null
          status: 'to_contact' | 'contacted' | 'quote_received' | 'shortlist' | 'booked' | 'declined'
          notes: string | null
          source_url: string | null
          verified_at: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          category: string
          name: string
          contact?: string | null
          website?: string | null
          status?: 'to_contact' | 'contacted' | 'quote_received' | 'shortlist' | 'booked' | 'declined'
          notes?: string | null
          source_url?: string | null
          verified_at?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          category?: string
          name?: string
          contact?: string | null
          website?: string | null
          status?: 'to_contact' | 'contacted' | 'quote_received' | 'shortlist' | 'booked' | 'declined'
          notes?: string | null
          source_url?: string | null
          verified_at?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      budget_items: {
        Row: {
          id: string
          wedding_id: string
          category: string
          label: string
          estimate_cents: number
          committed_cents: number | null
          status: 'draft' | 'quoted' | 'booked' | 'paid'
          vendor_id: string | null
          notes: string | null
          is_subtotal: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          category: string
          label: string
          estimate_cents?: number
          committed_cents?: number | null
          status?: 'draft' | 'quoted' | 'booked' | 'paid'
          vendor_id?: string | null
          notes?: string | null
          is_subtotal?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          category?: string
          label?: string
          estimate_cents?: number
          committed_cents?: number | null
          status?: 'draft' | 'quoted' | 'booked' | 'paid'
          vendor_id?: string | null
          notes?: string | null
          is_subtotal?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      payments: {
        Row: {
          id: string
          wedding_id: string
          budget_item_id: string
          amount_cents: number
          paid_at: string | null
          due_at: string | null
          status: 'pending' | 'paid' | 'overdue'
          reference: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          budget_item_id: string
          amount_cents: number
          paid_at?: string | null
          due_at?: string | null
          status?: 'pending' | 'paid' | 'overdue'
          reference?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          budget_item_id?: string
          amount_cents?: number
          paid_at?: string | null
          due_at?: string | null
          status?: 'pending' | 'paid' | 'overdue'
          reference?: string | null
          created_by?: string | null
          created_at?: string
        }
      }

      quotes: {
        Row: {
          id: string
          wedding_id: string
          vendor_id: string
          amount_cents: number | null
          currency: string
          scope: string | null
          status: 'received' | 'accepted' | 'declined'
          valid_until: string | null
          document_id: string | null
          extracted_data: Json | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          vendor_id: string
          amount_cents?: number | null
          currency?: string
          scope?: string | null
          status?: 'received' | 'accepted' | 'declined'
          valid_until?: string | null
          document_id?: string | null
          extracted_data?: Json | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          vendor_id?: string
          amount_cents?: number | null
          currency?: string
          scope?: string | null
          status?: 'received' | 'accepted' | 'declined'
          valid_until?: string | null
          document_id?: string | null
          extracted_data?: Json | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      shopping_items: {
        Row: {
          id: string
          wedding_id: string
          category: string
          label: string
          kind: 'buy' | 'rent'
          quantity: number
          unit_price_cents: number
          url: string | null
          vendor_id: string | null
          budget_item_id: string | null
          assignee: 'matthieu' | 'stephanie' | 'both' | null
          status: 'planned' | 'ordered' | 'received' | 'cancelled'
          notes: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          category: string
          label: string
          kind?: 'buy' | 'rent'
          quantity?: number
          unit_price_cents?: number
          url?: string | null
          vendor_id?: string | null
          budget_item_id?: string | null
          assignee?: 'matthieu' | 'stephanie' | 'both' | null
          status?: 'planned' | 'ordered' | 'received' | 'cancelled'
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          category?: string
          label?: string
          kind?: 'buy' | 'rent'
          quantity?: number
          unit_price_cents?: number
          url?: string | null
          vendor_id?: string | null
          budget_item_id?: string | null
          assignee?: 'matthieu' | 'stephanie' | 'both' | null
          status?: 'planned' | 'ordered' | 'received' | 'cancelled'
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      tasks: {
        Row: {
          id: string
          wedding_id: string
          title: string
          description: string | null
          priority: 'low' | 'medium' | 'high' | 'urgent'
          status: 'todo' | 'in_progress' | 'done' | 'cancelled'
          due_at: string | null
          assignee: 'matthieu' | 'stephanie' | 'both' | null
          parent_id: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          title: string
          description?: string | null
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'todo' | 'in_progress' | 'done' | 'cancelled'
          due_at?: string | null
          assignee?: 'matthieu' | 'stephanie' | 'both' | null
          parent_id?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          title?: string
          description?: string | null
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'todo' | 'in_progress' | 'done' | 'cancelled'
          due_at?: string | null
          assignee?: 'matthieu' | 'stephanie' | 'both' | null
          parent_id?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      guests: {
        Row: {
          id: string
          wedding_id: string
          household: string | null
          name: string
          age_group: 'adult' | 'child'
          rsvp: 'pending' | 'confirmed' | 'declined' | 'maybe'
          dietary_notes: string | null
          notes: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          household?: string | null
          name: string
          age_group?: 'adult' | 'child'
          rsvp?: 'pending' | 'confirmed' | 'declined' | 'maybe'
          dietary_notes?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          household?: string | null
          name?: string
          age_group?: 'adult' | 'child'
          rsvp?: 'pending' | 'confirmed' | 'declined' | 'maybe'
          dietary_notes?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      seating_tables: {
        Row: {
          id: string
          wedding_id: string
          name: string
          capacity: number
          position_x: number
          position_y: number
          orientation: 'horizontal' | 'vertical'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          name: string
          capacity: number
          position_x?: number
          position_y?: number
          orientation?: 'horizontal' | 'vertical'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          name?: string
          capacity?: number
          position_x?: number
          position_y?: number
          orientation?: 'horizontal' | 'vertical'
          created_at?: string
          updated_at?: string
        }
      }

      seating_assignments: {
        Row: {
          id: string
          wedding_id: string
          guest_id: string
          table_id: string
          seat_number: number | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          guest_id: string
          table_id: string
          seat_number?: number | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          guest_id?: string
          table_id?: string
          seat_number?: number | null
          created_at?: string
        }
      }

      documents: {
        Row: {
          id: string
          wedding_id: string
          storage_path: string
          mime_type: string
          size: number
          category: string
          title: string
          extracted_text: string | null
          uploaded_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          storage_path: string
          mime_type: string
          size?: number
          category?: string
          title: string
          extracted_text?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          storage_path?: string
          mime_type?: string
          size?: number
          category?: string
          title?: string
          extracted_text?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
      }

      inspirations: {
        Row: {
          id: string
          wedding_id: string
          title: string
          document_id: string | null
          url: string | null
          category: string
          notes: string | null
          is_favorite: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          title: string
          document_id?: string | null
          url?: string | null
          category?: string
          notes?: string | null
          is_favorite?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          title?: string
          document_id?: string | null
          url?: string | null
          category?: string
          notes?: string | null
          is_favorite?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      comments: {
        Row: {
          id: string
          wedding_id: string
          entity_type: string
          entity_id: string
          body: string
          author_id: string
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          entity_type: string
          entity_id: string
          body: string
          author_id: string
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          entity_type?: string
          entity_id?: string
          body?: string
          author_id?: string
          created_at?: string
        }
      }

      event_schedule: {
        Row: {
          id: string
          wedding_id: string
          start_at: string
          end_at: string | null
          title: string
          owner: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          start_at: string
          end_at?: string | null
          title: string
          owner?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          start_at?: string
          end_at?: string | null
          title?: string
          owner?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }

      chat_threads: {
        Row: {
          id: string
          wedding_id: string
          title: string | null
          is_shared: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          title?: string | null
          is_shared?: boolean
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          title?: string | null
          is_shared?: boolean
          created_by?: string | null
          created_at?: string
        }
      }

      chat_messages: {
        Row: {
          id: string
          thread_id: string
          wedding_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          author_id: string | null
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          thread_id: string
          wedding_id: string
          role: 'user' | 'assistant' | 'system'
          content: string
          author_id?: string | null
          metadata?: Json | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          thread_id?: string
          wedding_id?: string
          role?: 'user' | 'assistant' | 'system'
          content?: string
          author_id?: string | null
          metadata?: Json | null
          created_at?: string
        }
      }

      ai_proposals: {
        Row: {
          id: string
          wedding_id: string
          payload: Json
          status: 'pending' | 'applied' | 'rejected'
          created_by: string | null
          applied_by: string | null
          applied_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          payload: Json
          status?: 'pending' | 'applied' | 'rejected'
          created_by?: string | null
          applied_by?: string | null
          applied_at?: string | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          payload?: Json
          status?: 'pending' | 'applied' | 'rejected'
          created_by?: string | null
          applied_by?: string | null
          applied_at?: string | null
          created_at?: string
        }
      }

      activity_log: {
        Row: {
          id: string
          wedding_id: string
          actor_id: string
          action: string
          entity_type: string | null
          entity_id: string | null
          safe_summary: string | null
          created_at: string
        }
        Insert: {
          id?: string
          wedding_id: string
          actor_id: string
          action: string
          entity_type?: string | null
          entity_id?: string | null
          safe_summary?: string | null
          created_at?: string
        }
        Relationships: []
        Update: {
          id?: string
          wedding_id?: string
          actor_id?: string
          action?: string
          entity_type?: string | null
          entity_id?: string | null
          safe_summary?: string | null
          created_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
