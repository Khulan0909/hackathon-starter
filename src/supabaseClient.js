import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('VITE_SUPABASE_URL эсвэл VITE_SUPABASE_ANON_KEY алга байна. .env.local файлаа шалгаарай.')
}

export const supabase = createClient(url ?? '', key ?? '')
