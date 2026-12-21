// /api/config — ส่งค่า public config ให้ฝั่งเว็บ (Supabase URL + anon key)
// ไม่มีความลับจริงในนี้ (anon key ถูกป้องกันด้วย RLS) — ANTHROPIC key ไม่เคยถูกส่งออกมา
export default function handler(req, res) {
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
    requireCode: !!(process.env.OPERATOR_CODE || process.env.CHECKER_CODE),
  });
}
