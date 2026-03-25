const { createClient } = require('@supabase/supabase-js');

let supabase;

function getSupabase() {
  if (!supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;

    if (!url || !key) {
      throw new Error(
        'SUPABASE_URL e SUPABASE_ANON_KEY devem estar definidos no .env\n' +
        'Acesse seu projeto em https://supabase.com/dashboard → Settings → API'
      );
    }

    supabase = createClient(url, key);
  }
  return supabase;
}

module.exports = { getSupabase };
