import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// If env vars are missing, export a safe noop client to avoid crashing the app
let _supabase: any;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set. Using noop supabase client.');

  _supabase = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (_: any) => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signUp: async () => ({ data: {}, error: null }),
      signInWithPassword: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
    },
    from: (_: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
      insert: async () => ({ data: null, error: null }),
      like: () => ({ order: () => ({ limit: async () => ({ data: null, error: null }) }) }),
    }),
  } as unknown;
} else {
  _supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = _supabase as any;

export const generateBookingId = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const { data, error } = await supabase
    .from('appointments')
    .select('booking_id')
    .like('booking_id', `DS-${year}-%`)
    .order('booking_id', { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) {
    return `DS-${year}-000001`;
  }

  const lastId = data[0].booking_id;
  const num = parseInt(lastId.split('-')[2]) + 1;
  return `DS-${year}-${num.toString().padStart(6, '0')}`;
};
