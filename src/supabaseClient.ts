/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'

type Database = {
  public: {
    Tables: {
      boards: {
        id: string
        title: string
        position: number
        created_at: string
      }
      tasks: {
        id: string
        board_id: string
        title: string
        description: string
        status: string
        created_at: string
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
