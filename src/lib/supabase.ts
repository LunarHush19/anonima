import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://tfasyrbnhyxuqhidcdif.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmYXN5cmJuaHl4dXFoaWRjZGlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0NzM5NTksImV4cCI6MjA5MzA0OTk1OX0.ecCSRC-Yl_4iFBkiiX6BTBtzHzeMaMZ-6S5pM98eqvo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
