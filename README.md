# เว็บเก็บหน่วยไฟตู้ชาร์จ (สถานีสลับแบต) — Vercel + Supabase + Anthropic

เว็บให้พนักงานถ่าย/อัปรูปหน้าจอตู้ชาร์จ แยกตู้/กะ/วัน → อ่านด้วย AI → จับคู่ 2 หัว + ร้อยเชน (ในแท่น/ข้ามแท่น) → ตรวจความสมเหตุสมผลกับ SOC (แบต 282 kWh) → หน้า Record เรียงเวลา + Export
**พนักงานเข้าใช้ด้วยรหัส ไม่ต้องมีบัญชี** (ไม่เปิดเผยบัญชีเจ้าของ)

## โครงสร้าง
- `index.html` — หน้าเว็บทั้งหมด (UI + ตรรกะวิเคราะห์)
- `api/ocr.js` — อ่านรูปด้วย Anthropic API (เก็บ key ฝั่งเซิร์ฟเวอร์)
- `api/config.js` — ส่ง Supabase URL/anon key ให้ฝั่งเว็บ
- `api/auth.js` — ตรวจรหัสเข้าใช้ คืนบทบาท (operator/checker)
- `schema.sql` — ตาราง + RLS + bucket ของ Supabase

## ขั้นตอน deploy (ทำครั้งเดียว)

### 1) Supabase
1. สร้าง Project ใหม่ที่ https://supabase.com
2. เมนู **SQL Editor → New query** → วางทั้งไฟล์ `schema.sql` → **Run** (สร้างตาราง + bucket `photos` + เปิด Realtime)
3. เมนู **Storage** → ตรวจว่ามี bucket ชื่อ `photos` และเป็น **Public**
4. เมนู **Project Settings → API** → คัดลอก **Project URL** และ **anon public key** ไว้

### 2) Anthropic
1. ไปที่ https://console.anthropic.com → **API Keys** → **Create Key** → คัดลอกไว้ (ขึ้นครั้งเดียว)
2. ตรวจว่ามี credit/บิลสำหรับใช้งาน API

### 3) Vercel
1. Push โค้ดนี้ขึ้น GitHub repo แล้ว **Import** เข้า Vercel (New Project → เลือก repo)
2. ก่อนกด Deploy ใส่ **Environment Variables** ดังนี้:

| ชื่อ | ค่า |
|---|---|
| `ANTHROPIC_API_KEY` | key จาก Anthropic |
| `OCR_MODEL` | (ไม่ใส่ก็ได้) โมเดลที่รองรับรูป เช่น `claude-sonnet-5-5` (ถูกกว่า: ลองรุ่น haiku) |
| `SUPABASE_URL` | Project URL จาก Supabase |
| `SUPABASE_ANON_KEY` | anon public key จาก Supabase |
| `OPERATOR_CODE` | รหัสสำหรับพนักงาน (อัปรูปอย่างเดียว) |
| `CHECKER_CODE` | รหัสสำหรับผู้ตรวจ (ตรวจ/ยืนยัน/ลบ/Export) |

3. กด **Deploy** → ได้ลิงก์เว็บ แชร์ให้พนักงาน + ผู้ตรวจ (บอกรหัสแยกกัน)

## หมายเหตุความปลอดภัย (v1)
- **ANTHROPIC_API_KEY ไม่เคยออกจากเซิร์ฟเวอร์** — ฝั่งเว็บเรียกผ่าน `/api/ocr` และ `/api/ocr` ตรวจรหัสก่อนทุกครั้ง (กันคนสุ่มยิงให้เสียเงิน)
- ฐานข้อมูล/รูปใช้ **anon key + RLS แบบเปิด** เหมาะกับใช้ภายใน ถ้าต้องการเข้มขึ้นภายหลัง เปลี่ยน policy ใน `schema.sql` ให้อิง secret/auth ได้
- เปลี่ยนรหัสเมื่อไร แก้ค่า env ที่ Vercel แล้ว Redeploy

## ปรับแต่ง (อยู่ใน `index.html` ส่วนบนของ `<script>`)
- `BATTERY_KWH = 282` — ขนาดแบต
- กรอบสีความสมเหตุสมผล (ปกติ 90–108%, ผ่อนเมื่อ ΔSOC น้อย)
- `CHAIN_WINDOW_MIN = 240` — กรอบเวลาถือว่าต่อเนื่อง
- `IMG_MAX=1600, IMG_Q=0.72` — การบีบรูปก่อนอัป
