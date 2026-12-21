// /api/auth — ตรวจรหัสเข้าใช้ คืนบทบาท (operator/checker) โดยไม่เปิดเผยรหัสให้ฝั่งเว็บ
export default function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const { code } = req.body || {};
  const op = (process.env.OPERATOR_CODE || "").trim();
  const ck = (process.env.CHECKER_CODE || "").trim();
  const c = String(code || "").trim();
  let role = null;
  if (ck && c === ck) role = "checker";
  else if (op && c === op) role = "operator";
  if (!role) { res.status(401).json({ error: "bad_code" }); return; }
  res.status(200).json({ role });
}
