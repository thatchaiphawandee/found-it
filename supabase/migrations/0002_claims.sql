-- FOUND IT — 0002: ownership claims
-- Run after 0001 in the Supabase SQL Editor.
--
-- Claims are created and changed only through these functions. They run as
-- security definer so they can read item_secrets and write claims/notifications,
-- and each one checks who is calling before doing anything.
--
-- User-facing errors use `raise exception` (SQLSTATE P0001) with a Thai message;
-- the app shows P0001 messages as-is and replaces every other error with a generic one.

-- The question a claimant must answer. Never the answer.
create function public.get_secret_question(p_item_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select s.secret_question
  from public.item_secrets s join public.items i on i.id = s.item_id
  where s.item_id = p_item_id and i.type = 'found' and i.status = 'active' and auth.uid() is not null;
$$;

-- Returns true when the answer matched. A wrong answer is stored as a rejected
-- claim so it counts toward the attempt limit; only correct answers reach the finder.
create function public.submit_claim(p_item_id uuid, p_answer text, p_message text default '')
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  it public.items;
  hash text;
  ok boolean;
begin
  if uid is null then raise exception 'กรุณาเข้าสู่ระบบก่อน'; end if;

  select * into it from public.items where id = p_item_id for update;  -- lock: one decision at a time per item
  if not found or it.type <> 'found' or it.status <> 'active' then
    raise exception 'ของชิ้นนี้ไม่ได้เปิดรับคำขอแล้ว';
  end if;
  if it.user_id = uid then raise exception 'คุณขอรับของที่ตัวเองแจ้งไม่ได้'; end if;
  if exists (select 1 from public.claims where item_id = p_item_id and claimant_id = uid and status = 'pending') then
    raise exception 'คุณมีคำขอที่รอผู้พบตรวจสอบอยู่แล้ว';
  end if;
  if (select count(*) from public.claims where item_id = p_item_id and claimant_id = uid) >= 3 then
    raise exception 'คุณตอบครบ 3 ครั้งแล้ว ติดต่อผู้ดูแลระบบหากเป็นของคุณจริง';
  end if;
  if (select count(*) from public.claims where claimant_id = uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'ส่งคำขอบ่อยเกินไป ลองใหม่ในอีกหนึ่งชั่วโมง';
  end if;
  if char_length(coalesce(p_message, '')) > 500 then raise exception 'ข้อความยาวเกิน 500 ตัวอักษร'; end if;

  select secret_answer_hash into hash from public.item_secrets where item_id = p_item_id;
  ok := hash is not null and extensions.crypt(public.normalize_answer(coalesce(p_answer, '')), hash) = hash;

  insert into public.claims (item_id, claimant_id, verified, message, status)
  values (p_item_id, uid, ok, trim(coalesce(p_message, '')), case when ok then 'pending' else 'rejected' end);

  if ok then
    insert into public.notifications (user_id, title, message, link)
    values (it.user_id, 'มีคนขอรับของที่คุณพบ',
            'มีคนตอบคำถามยืนยันของ "' || it.title || '" ถูกต้อง กรุณาตรวจสอบคำขอ', '/items/' || it.id);
  end if;
  return ok;
end $$;

-- Finder (or admin) approves or rejects a pending claim.
-- Approving puts the item on hold and turns away the other pending claims.
create function public.review_claim(p_claim_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.claims;
  it public.items;
begin
  select * into c from public.claims where id = p_claim_id for update;
  if not found then raise exception 'ไม่พบคำขอนี้'; end if;
  select * into it from public.items where id = c.item_id for update;
  if it.user_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'เฉพาะผู้ที่แจ้งพบของเท่านั้นที่ตรวจสอบคำขอได้';
  end if;
  if c.status <> 'pending' then raise exception 'คำขอนี้ถูกตรวจสอบไปแล้ว'; end if;

  if p_approve then
    update public.claims set status = 'approved', updated_at = now() where id = c.id;
    update public.items set status = 'pending' where id = it.id;
    insert into public.notifications (user_id, title, message, link)
    values (c.claimant_id, 'คำขอรับของได้รับการอนุมัติ',
            'ผู้พบ "' || it.title || '" อนุมัติคำขอของคุณแล้ว ดูช่องทางติดต่อเพื่อนัดรับของ', '/my-claims');

    with others as (
      update public.claims set status = 'rejected', updated_at = now()
      where item_id = it.id and status = 'pending' and id <> c.id
      returning claimant_id
    )
    insert into public.notifications (user_id, title, message, link)
    select claimant_id, 'คำขอรับของไม่ได้รับการอนุมัติ',
           'ผู้พบ "' || it.title || '" อนุมัติคำขอของคนอื่นแล้ว', '/my-claims'
    from others;
  else
    update public.claims set status = 'rejected', updated_at = now() where id = c.id;
    insert into public.notifications (user_id, title, message, link)
    values (c.claimant_id, 'คำขอรับของไม่ได้รับการอนุมัติ',
            'ผู้พบ "' || it.title || '" ปฏิเสธคำขอของคุณ', '/my-claims');
  end if;
end $$;

-- After the handover happens in person, the finder (or admin) closes the loop.
create function public.confirm_return(p_claim_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.claims;
  it public.items;
begin
  select * into c from public.claims where id = p_claim_id for update;
  if not found then raise exception 'ไม่พบคำขอนี้'; end if;
  select * into it from public.items where id = c.item_id for update;
  if it.user_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'เฉพาะผู้ที่แจ้งพบของเท่านั้นที่ยืนยันการส่งคืนได้';
  end if;
  if c.status <> 'approved' then raise exception 'ต้องอนุมัติคำขอก่อนยืนยันการส่งคืน'; end if;

  update public.claims set status = 'returned', updated_at = now() where id = c.id;
  update public.items set status = 'returned' where id = it.id;
  insert into public.notifications (user_id, title, message, link)
  values (c.claimant_id, 'ส่งคืนของเรียบร้อย', '"' || it.title || '" ถูกบันทึกว่าส่งคืนแล้ว', '/my-claims');
end $$;

-- Claims on one item, for its finder (or admin). The claimant's email is shared
-- only after approval, so the two can arrange the handover.
create function public.get_item_claims(p_item_id uuid)
returns table (id uuid, status text, verified boolean, message text, created_at timestamptz,
               claimant_name text, claimant_email text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.message, c.created_at, p.full_name,
         case when c.status in ('approved', 'returned') then p.email end
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = c.claimant_id
  where c.item_id = p_item_id and (i.user_id = auth.uid() or public.is_admin())
  order by c.created_at desc;
$$;

-- The caller's own claims, with the finder's contact once approved.
create function public.get_my_claims()
returns table (id uuid, status text, verified boolean, created_at timestamptz,
               item_id uuid, item_title text, item_image_url text, item_location text,
               finder_name text, finder_email text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.status, c.verified, c.created_at, i.id, i.title, i.image_url, i.location,
         case when c.status in ('approved', 'returned') then p.full_name end,
         case when c.status in ('approved', 'returned') then p.email end
  from public.claims c
  join public.items i on i.id = c.item_id
  join public.profiles p on p.id = i.user_id
  where c.claimant_id = auth.uid()
  order by c.created_at desc;
$$;

revoke execute on function public.get_secret_question, public.submit_claim, public.review_claim,
  public.confirm_return, public.get_item_claims, public.get_my_claims from public, anon;
grant execute on function public.get_secret_question, public.submit_claim, public.review_claim,
  public.confirm_return, public.get_item_claims, public.get_my_claims to authenticated;
