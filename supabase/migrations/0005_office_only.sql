-- FOUND IT — 0005: found items always go to the discipline office
-- Run after 0004 in the Supabase SQL Editor.
--
-- The school decided every found item is handed in at the discipline office;
-- finders no longer keep items and arrange returns themselves. Items already
-- marked 'finder' keep working through the 0002 flow until they are closed.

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
