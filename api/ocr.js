// /api/ocr — อ่านรูปหน้าจอตู้ชาร์จด้วย Anthropic API (เก็บ API key ไว้ฝั่งเซิร์ฟเวอร์เท่านั้น)
// POST { image: <base64 ไม่รวม prefix>, mediaType: "image/jpeg", code: "<รหัสพนักงาน/ผู้ตรวจ>" }
// ตอบ { text: "<JSON string จากโมเดล>" }  — ฝั่งเว็บเป็นคน parse

const OCR_PROMPT = `You are reading a photo of an EV battery-swap charger touchscreen, the page titled "Record".
It shows a header and a table. Read EXACTLY what is printed. DO NOT guess. If a cell is blurry/unreadable, use null and lower confidence.
Header fields: "Historical-records" (a count), "Query date" (Year/Mon/Day).
Table columns in order: Plug No. | Start time | End time | Start SOC | End SOC | Charging power | Charge amount | Stop reason | Card No.
Times are printed like "01.23" meaning 01:23 (hours.minutes). "Charging power" is energy in kWh (e.g. 113.51). "Charge amount" is money (often 0.00).
Return ONLY JSON, no prose, this exact shape:
{"historicalRecords": <int|null>, "queryDate": "YYYY-MM-DD"|null,
 "rows": [ {"plug": <1|2|int>, "startTime":"HH:MM", "endTime":"HH:MM", "startSoc":<int|null>, "endSoc":<int|null>, "kwh":<number|null>, "chargeAmount":<number|null>, "stopReason":"<text>", "cardNo":"<text>"|null, "confidence":<0..1>} ] }
Only include real data rows (skip header/empty). Keep row order top-to-bottom.`;

function codeOk(code) {
  const op = (process.env.OPERATOR_CODE || "").trim();
  const ck = (process.env.CHECKER_CODE || "").trim();
  if (!op && !ck) return true; // ไม่ตั้งรหัส = เปิดใช้ได้ (ไม่แนะนำสำหรับ production)
  const c = String(code || "").trim();
  return (op && c === op) || (ck && c === ck);
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  try {
    const { image, mediaType, code } = req.body || {};
    if (!codeOk(code)) { res.status(401).json({ error: "unauthorized" }); return; }
    if (!image) { res.status(400).json({ error: "no image" }); return; }
    if (!process.env.ANTHROPIC_API_KEY) { res.status(500).json({ error: "server missing ANTHROPIC_API_KEY" }); return; }

    const model = process.env.OCR_MODEL || "claude-sonnet-5-5";
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 2500,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType || "image/jpeg", data: image } },
            { type: "text", text: OCR_PROMPT },
          ],
        }],
      }),
    });
    const j = await r.json();
    if (!r.ok) { res.status(502).json({ error: "anthropic_error", detail: j }); return; }
    const text = (j.content && j.content[0] && j.content[0].text) || "";
    res.status(200).json({ text });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
}
