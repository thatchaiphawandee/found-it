-- FOUND IT — 0006: staff judge verification answers
-- Run after 0005 in the Supabase SQL Editor.
--
-- An exact-match answer turned real owners away when they worded it differently
-- ("navy" vs "dark blue"). Staff now check every claimant in person, so for office
-- items the answer is evidence for staff, not a gate:
--   * a wrong answer still reaches the office queue, flagged "did not match"
--   * staff see what the claimant typed and the answer the finder set
-- Both answers live in tables with no grants: only the admin-only queue reads them.
-- The 3-attempt limit per item stays, so nobody can guess endlessly.

alter table public.item_secrets add column secret_answer text;  -- null for items reported before 0006

create table public.claim_answers (
  claim_id uuid primary key references public.claims (id) on delete cascade,
  answer text not null
);
alter table public.claim_answers enable row level security;  -- no grants, no policies: API cannot read it

-- The finder no longer reads claims on items the office holds.
drop policy claims_select on public.claims;
create policy claims_select on public.claims for select to authenticated
  using (
    claimant_id = auth.uid()
    or exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid() and i.custody = 'finder')
    or public.is_admin()
  );

create or replace function public.create_report(
  p_type text, p_title text, p_description text, p_category text, p_color text,
  p_location text, p_event_date date, p_image_url text,
  p_secret_question text default null, p_secret_answer text default null,
  p_custody text default 'finder'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
  -- Every found item goes through the discipline office. p_custody stays in the
  -- signature so older callers still work; anything but the two old values is refused.
  keep text := case when p_type = 'found' then 'office_pending' else 'finder' end;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_event_date > current_date + 1 then raise exception 'Date cannot be in the future'; end if;
  if p_custody not in ('finder', 'office_pending') then raise exception 'Invalid custody'; end if;
  if p_type = 'found' and (coalesce(trim(p_secret_question), '') = '' or coalesce(trim(p_secret_answer), '') = '') then
    raise exception 'Found items need a verification question and answer';
  end if;

  insert into public.items (user_id, type, title, description, category, color, location, event_date, image_url, custody)
  values (uid, p_type, trim(p_title), trim(coalesce(p_description, '')), p_category, p_color,
          trim(p_location), p_event_date, p_image_url, keep)
  returning id into new_id;

  if p_type = 'found' then
    insert into public.item_secrets (item_id, secret_question, secret_answer_hash, secret_answer)
    values (new_id, trim(p_secret_question),
            extensions.crypt(public.normalize_answer(p_secret_answer), extensions.gen_salt('bf')),
            trim(p_secret_answer));
  end if;
  if keep = 'office_pending' then
    perform public.notify_admins('มีของรอรับเข้าห้องปกครอง',
      'นักเรียนแจ้งว่ากำลังนำ "' || trim(p_title) || '" มาส่ง', '/admin?tab=office');
  end if;
  return new_id;
end $$;

create or replace function public.submit_claim(p_item_id uuid, p_answer text, p_message text default '')
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  it public.items;
  hash text;
  ok boolean;
  new_claim uuid;
begin
  if uid is null then raise exception 'กรุณาเข้าสู่ระบบก่อน'; end if;

  select * into it from public.items where id = p_item_id for update;
  if not found or it.type <> 'found' or it.status <> 'active' then
    raise exception 'ของชิ้นนี้ไม่ได้เปิดรับคำขอแล้ว';
  end if;
  if it.user_id = uid then raise exception 'คุณขอรับของที่ตัวเองแจ้งไม่ได้'; end if;
  if exists (select 1 from public.claims where item_id = p_item_id and claimant_id = uid and status = 'pending') then
    raise exception 'คุณมีคำขอที่รอตรวจสอบอยู่แล้ว';
  end if;
  if (select count(*) from public.claims where item_id = p_item_id and claimant_id = uid) >= 3 then
    raise exception 'คุณตอบครบ 3 ครั้งแล้ว ติดต่อห้องปกครองหากเป็นของคุณจริง';
  end if;
  if (select count(*) from public.claims where claimant_id = uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'ส่งคำขอบ่อยเกินไป ลองใหม่ในอีกหนึ่งชั่วโมง';
  end if;
  if char_length(coalesce(p_message, '')) > 500 then raise exception 'ข้อความยาวเกิน 500 ตัวอักษร'; end if;

  select secret_answer_hash into hash from public.item_secrets where item_id = p_item_id;
  ok := hash is not null and extensions.crypt(public.normalize_answer(coalesce(p_answer, '')), hash) = hash;

  -- Office items: every answer reaches staff, flagged by whether it matched, so a
  -- real owner who words it differently ("navy" for "dark blue") is not turned away.
  -- Finder-kept items (before 0005) keep the old rule: a wrong answer is rejected.
  insert into public.claims (item_id, claimant_id, verified, message, status)
  values (p_item_id, uid, ok, trim(coalesce(p_message, '')),
          case when ok or it.custody <> 'finder' then 'pending' else 'rejected' end)
  returning id into new_claim;
  insert into public.claim_answers (claim_id, answer) values (new_claim, trim(coalesce(p_answer, '')));

  if ok and it.custody = 'finder' then
    insert into public.notifications (user_id, title, message, link)
    values (it.user_id, 'มีคนขอรับของที่คุณพบ',
            'มีคนตอบคำถามยืนยันของ "' || it.title || '" ถูกต้อง กรุณาตรวจสอบคำขอ', '/items/' || it.id);
  elsif it.custody <> 'finder' then
    perform public.notify_admins('มีคำขอรับของรอตรวจ',
      'มีคนขอรับ "' || it.title || '" (' || case when ok then 'ตอบตรง' else 'ตอบไม่ตรง' end || ')', '/admin?tab=office');
  end if;
  return ok;
end $$;

-- Return type changes (both answers), so drop and recreate.
drop function public.get_office_queue();
create function public.get_office_queue()
returns table (claim_id uuid, claim_status text, verified boolean, message text, claimed_at timestamptz,
               claimant_name text, claimant_email text, pickup_code text,
               item_id uuid, item_title text, item_image_url text, custody text,
               claimant_answer text, secret_question text, secret_answer text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.message, c.created_at, p.full_name, p.email,
         public.pickup_code(c.id), i.id, i.title, i.image_url, i.custody,
         a.answer, s.secret_question, s.secret_answer
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = c.claimant_id
  left join public.claim_answers a on a.claim_id = c.id
  left join public.item_secrets s on s.item_id = i.id
  where public.is_admin() and i.custody <> 'finder' and c.status in ('pending', 'approved')
  order by c.status desc, c.verified desc, c.created_at;  -- pending first (matched answers on top), then waiting for pickup
$$;

revoke execute on function public.get_office_queue from public, anon;
grant execute on function public.get_office_queue to authenticated;
