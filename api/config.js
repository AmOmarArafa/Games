// بيرجّع إعدادات Supabase العامة من متغيرات Vercel (لو Supabase متوصّل بالمشروع)
// المفتاح العام (anon / publishable) معمول إنه يتشاف في المتصفح.
// عمره ما بيرجّع service_role أو secret key.
module.exports = (req, res) => {
  const env = process.env;
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    || env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!url || !key) {
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: false }));
    return;
  }
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true, url, key }));
};
