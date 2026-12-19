import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { readConfig } from '../config.mjs'

let supabase = null
let initialized = false
export function getSupabase() {
  if (!readConfig().storage) return { supabase: null, isSupabaseAvailable: false }
  return connect()
}
export function getTripSupabase() {
  return readConfig().tripStorage ? connect().supabase : null
}
export function budgetDatabase() {
  const c = readConfig()
  return c.tripStorage || (c.aiPreview && c.ai) || c.mapsPreview ? connect().supabase : null
}
function connect() {
  if (!initialized) {
    initialized = true
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (url && key) {
      try {
        supabase = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false }
        })
      } catch {
        console.error('Supabase initialization failed; persistent features are unavailable.')
      }
    }
  }
  return { supabase, isSupabaseAvailable: Boolean(supabase) }
}
