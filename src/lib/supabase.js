import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://rhjhraoztkkexetgtvai.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJoamhyYW96dGtrZXhldGd0dmFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNDg1NzMsImV4cCI6MjA4ODgyNDU3M30.IeHnzlaYbph3rV6WNX-BNG9evs_Wdmr-SUDaWAyF0a4'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
