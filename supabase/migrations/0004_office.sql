-- FOUND IT — 0004: the discipline office as custodian
-- Run after 0003 in the Supabase SQL Editor.
--
-- At school, found things usually go to the discipline office (ห้องปกครอง).
-- A found item now says where it is:
--   finder          the finder keeps it; the finder reviews claims (the 0002 flow)
--   office_pending  the finder says it is going to the office; staff has not logged it in yet
--   office          staff has it; staff (admins) review claims and hand it back in person
-- Office items never share anyone's email: the owner shows a pickup code and student ID.

alter table public.items
  add column custody text not null default 'finder'
    check (custody in ('finder', 'office_pending', 'office')),
  add column received_by uuid references public.profiles (id) on delete set null,
  add column received_at timestamptz;

alter table public.claims
  add column handled_by uuid references public.profiles (id) on delete set null;

-- Custody and the receipt fields are staff-only. Owners can still edit everything else.
create or replace function public.protect_item() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.user_id <> old.user_id or new.type <> old.type or new.created_at <> old.created_at then
    raise exception 'Not allowed to change owner, type or created_at';
  end if;
  if (new.custody, new.received_by, new.received_at) is distinct from (old.custody, old.received_by, old.received_at)
     and not public.is_admin() then
    raise exception 'เฉพาะครูห้องปกครองเท่านั้นที่เปลี่ยนที่เก็บของได้';
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Short code the owner shows at the office. Derived from the claim id, so nothing to store.
create function public.pickup_code(p_claim_id uuid) returns text
language sql immutable set search_path = '' as $$
  select upper(left(replace(p_claim_id::text, '-', ''), 6));
$$;

-- Office items are handled by staff, finder items by the finder.
create function public.can_handle(it public.items) returns boolean
language sql stable set search_path = '' as $$
  select public.is_admin() or (it.custody = 'finder' and it.user_id = auth.uid());
$$;

-- Every admin gets the same notification.
create function public.notify_admins(p_title text, p_message text, p_link text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, message, link)
  select id, p_title, p_message, p_link from public.profiles where role = 'admin';
$$;

-- create_report gains where a found item is kept (the app sends it; default keeps old callers on the finder flow).
drop function public.create_report(text, text, text, text, text, text, date, text, text, text);
create function public.create_report(
  p_type text, p_title text, p_description text, p_category text, p_color text,
  p_location text, p_event_date date, p_image_url text,
  p_secret_question text default null, p_secret_answer text default null,
  p_custody text default 'finder'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
  keep text := case when p_type = 'found' then p_custody else 'finder' end;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_event_date > current_date + 1 then raise exception 'Date cannot be in the future'; end if;
  if keep not in ('finder', 'office_pending') then raise exception 'Invalid custody'; end if;
  if p_type = 'found' and (coalesce(trim(p_secret_question), '') = '' or coalesce(trim(p_secret_answer), '') = '') then
    raise exception 'Found items need a verification question and answer';
  end if;

  insert into public.items (user_id, type, title, description, category, color, location, event_date, image_url, custody)
  values (uid, p_type, trim(p_title), trim(coalesce(p_description, '')), p_category, p_color,
          trim(p_location), p_event_date, p_image_url, keep)
  returning id into new_id;

  if p_type = 'found' then
    insert into public.item_secrets (item_id, secret_question, secret_answer_hash)
    values (new_id, trim(p_secret_question),
            extensions.crypt(public.normalize_answer(p_secret_answer), extensions.gen_salt('bf')));
  end if;
  if keep = 'office_pending' then
    perform public.notify_admins('มีของรอรับเข้าห้องปกครอง',
      'นักเรียนแจ้งว่ากำลังนำ "' || trim(p_title) || '" มาส่ง', '/admin?tab=office');
  end if;
  return new_id;
end $$;

-- Staff logs an item in when it physically arrives at the office.
create function public.receive_item(p_item_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  it public.items;
begin
  if not public.is_admin() then raise exception 'เฉพาะครูห้องปกครองเท่านั้น'; end if;
  select * into it from public.items where id = p_item_id for update;
  if not found or it.type <> 'found' then raise exception 'ไม่พบของชิ้นนี้'; end if;
  if it.custody = 'office' then raise exception 'ของชิ้นนี้รับเข้าห้องปกครองแล้ว'; end if;

  update public.items set custody = 'office', received_by = auth.uid(), received_at = now() where id = it.id;
  insert into public.notifications (user_id, title, message, link)
  values (it.user_id, 'ห้องปกครองรับของแล้ว', 'ขอบคุณที่นำ "' || it.title || '" มาส่ง', '/items/' || it.id);
end $$;

-- submit_claim: unchanged checks; the notification goes to staff for office items.
create or replace function public.submit_claim(p_item_id uuid, p_answer text, p_message text default '')
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  it public.items;
  hash text;
  ok boolean;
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

  insert into public.claims (item_id, claimant_id, verified, message, status)
  values (p_item_id, uid, ok, trim(coalesce(p_message, '')), case when ok then 'pending' else 'rejected' end);

  if ok and it.custody = 'finder' then
    insert into public.notifications (user_id, title, message, link)
    values (it.user_id, 'มีคนขอรับของที่คุณพบ',
            'มีคนตอบคำถามยืนยันของ "' || it.title || '" ถูกต้อง กรุณาตรวจสอบคำขอ', '/items/' || it.id);
  elsif ok then
    perform public.notify_admins('มีคำขอรับของรอตรวจ',
      'มีคนขอรับ "' || it.title || '" และตอบคำถามถูก', '/admin?tab=office');
  end if;
  return ok;
end $$;

create or replace function public.review_claim(p_claim_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.claims;
  it public.items;
  who text;
  approved_msg text;
begin
  select * into c from public.claims where id = p_claim_id for update;
  if not found then raise exception 'ไม่พบคำขอนี้'; end if;
  select * into it from public.items where id = c.item_id for update;
  if not public.can_handle(it) then
    raise exception 'คุณไม่มีสิทธิ์ตรวจสอบคำขอนี้';
  end if;
  if c.status <> 'pending' then raise exception 'คำขอนี้ถูกตรวจสอบไปแล้ว'; end if;

  who := case when it.custody = 'finder' then 'ผู้พบ' else 'ห้องปกครอง' end;
  approved_msg := case when it.custody = 'finder'
    then 'ผู้พบ "' || it.title || '" อนุมัติคำขอของคุณแล้ว ดูช่องทางติดต่อเพื่อนัดรับของ'
    else 'มารับ "' || it.title || '" ที่ห้องปกครอง แสดงรหัส ' || public.pickup_code(c.id) || ' และบัตรนักเรียน' end;

  if p_approve then
    update public.claims set status = 'approved', updated_at = now(), handled_by = auth.uid() where id = c.id;
    update public.items set status = 'pending' where id = it.id;
    insert into public.notifications (user_id, title, message, link)
    values (c.claimant_id, 'คำขอรับของได้รับการอนุมัติ', approved_msg, '/my-claims');

    with others as (
      update public.claims set status = 'rejected', updated_at = now(), handled_by = auth.uid()
      where item_id = it.id and status = 'pending' and id <> c.id
      returning claimant_id
    )
    insert into public.notifications (user_id, title, message, link)
    select claimant_id, 'คำขอรับของไม่ได้รับการอนุมัติ',
           who || 'อนุมัติคำขอของคนอื่นสำหรับ "' || it.title || '" แล้ว', '/my-claims'
    from others;
  else
    update public.claims set status = 'rejected', updated_at = now(), handled_by = auth.uid() where id = c.id;
    insert into public.notifications (user_id, title, message, link)
    values (c.claimant_id, 'คำขอรับของไม่ได้รับการอนุมัติ',
            who || 'ปฏิเสธคำขอรับ "' || it.title || '"', '/my-claims');
  end if;
end $$;

create or replace function public.confirm_return(p_claim_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.claims;
  it public.items;
begin
  select * into c from public.claims where id = p_claim_id for update;
  if not found then raise exception 'ไม่พบคำขอนี้'; end if;
  select * into it from public.items where id = c.item_id for update;
  if not public.can_handle(it) then
    raise exception 'คุณไม่มีสิทธิ์ยืนยันการส่งคืนนี้';
  end if;
  if c.status <> 'approved' then raise exception 'ต้องอนุมัติคำขอก่อนยืนยันการส่งคืน'; end if;

  update public.claims set status = 'returned', updated_at = now(), handled_by = auth.uid() where id = c.id;
  update public.items set status = 'returned' where id = it.id;
  insert into public.notifications (user_id, title, message, link)
  values (c.claimant_id, 'ส่งคืนของเรียบร้อย', '"' || it.title || '" ถูกบันทึกว่าส่งคืนแล้ว', '/my-claims');
end $$;

-- The finder no longer sees claims on office items; staff sees all. No email on office items.
create or replace function public.get_item_claims(p_item_id uuid)
returns table (id uuid, status text, verified boolean, message text, created_at timestamptz,
               claimant_name text, claimant_email text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.message, c.created_at, p.full_name,
         case when c.status in ('approved', 'returned') and i.custody = 'finder' then p.email end
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = c.claimant_id
  where c.item_id = p_item_id and public.can_handle(i)
  order by c.created_at desc;
$$;

-- Return type changes (custody, pickup code), so drop and recreate.
drop function public.get_my_claims();
create function public.get_my_claims()
returns table (id uuid, status text, verified boolean, created_at timestamptz,
               item_id uuid, item_title text, item_image_url text, item_location text,
               finder_name text, finder_email text, custody text, pickup_code text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.created_at, i.id, i.title, i.image_url, i.location,
         case when c.status in ('approved', 'returned') and i.custody = 'finder' then p.full_name end,
         case when c.status in ('approved', 'returned') and i.custody = 'finder' then p.email end,
         i.custody,
         case when c.status = 'approved' and i.custody <> 'finder' then public.pickup_code(c.id) end
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = i.user_id
  where c.claimant_id = auth.uid()
  order by c.created_at desc;
$$;

-- Staff desk: everything the office is handling, newest first. Admin only.
create function public.get_office_queue()
returns table (claim_id uuid, claim_status text, verified boolean, message text, claimed_at timestamptz,
               claimant_name text, claimant_email text, pickup_code text,
               item_id uuid, item_title text, item_image_url text, custody text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.message, c.created_at, p.full_name, p.email,
         public.pickup_code(c.id), i.id, i.title, i.image_url, i.custody
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = c.claimant_id
  where public.is_admin() and i.custody <> 'finder' and c.status in ('pending', 'approved')
  order by c.status desc, c.created_at;  -- pending first, then waiting for pickup
$$;

revoke execute on function public.create_report, public.receive_item, public.get_my_claims,
  public.get_office_queue, public.notify_admins, public.can_handle, public.pickup_code from public, anon;
grant execute on function public.create_report, public.receive_item, public.get_my_claims,
  public.get_office_queue to authenticated;
