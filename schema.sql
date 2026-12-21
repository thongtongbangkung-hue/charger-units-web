-- ===========================================================
-- Supabase schema — เว็บเก็บหน่วยไฟตู้ชาร์จ (สถานีสลับแบต)
-- รันใน Supabase → SQL Editor → New query → วางทั้งหมด → Run
-- ===========================================================

-- ตารางทั้งหมดเก็บข้อมูลหลักไว้ใน payload (jsonb) + มีคอลัมน์ date/tu/shift ไว้ query/filter
create table if not exists records (
  id text primary key,
  date text, tu int, shift text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
create table if not exists photos (
  id text primary key,
  date text, tu int, shift text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
create table if not exists moves (
  id text primary key,
  date text, tu int, shift text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
create table if not exists confirms (
  id text primary key,
  date text, tu int, shift text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
create table if not exists shift_approvals (
  id text primary key,
  date text, tu int, shift text,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

create index if not exists records_date_idx on records(date);
create index if not exists photos_date_idx  on photos(date);
create index if not exists moves_date_idx   on moves(date);
create index if not exists confirms_date_idx on confirms(date);

-- ---- Realtime: ให้หน้าเว็บอัปเดตสดเมื่อมีคนเพิ่มข้อมูล ----
alter publication supabase_realtime add table records;
alter publication supabase_realtime add table photos;
alter publication supabase_realtime add table moves;
alter publication supabase_realtime add table confirms;
alter publication supabase_realtime add table shift_approvals;

-- ---- RLS ----
-- หมายเหตุความปลอดภัย: เวอร์ชันนี้เปิดให้ anon อ่าน/เขียนได้ (ใช้ภายใน + ป้องกันชั้นรหัสที่หน้าเว็บ/ocr)
-- ถ้าต้องการเข้มขึ้นภายหลัง ค่อยเปลี่ยนเป็น policy อิง auth/secret ได้
alter table records enable row level security;
alter table photos enable row level security;
alter table moves enable row level security;
alter table confirms enable row level security;
alter table shift_approvals enable row level security;

do $$
declare t text;
begin
  foreach t in array array['records','photos','moves','confirms','shift_approvals'] loop
    execute format('drop policy if exists anon_all on %I;', t);
    execute format('create policy anon_all on %I for all to anon using (true) with check (true);', t);
  end loop;
end $$;

-- ===========================================================
-- Storage bucket สำหรับรูป
-- ทำผ่านหน้า Supabase → Storage → New bucket → ชื่อ "photos" → Public bucket = ON
-- (หรือรัน SQL ด้านล่าง)
-- ===========================================================
insert into storage.buckets (id, name, public)
values ('photos','photos', true)
on conflict (id) do update set public = true;

-- อนุญาต anon อัป/อ่าน/ลบ ใน bucket photos
drop policy if exists photos_anon_all on storage.objects;
create policy photos_anon_all on storage.objects
  for all to anon using (bucket_id = 'photos') with check (bucket_id = 'photos');
