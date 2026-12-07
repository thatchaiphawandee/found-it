-- FOUND IT — 0003: admin tools
-- Run after 0002 in the Supabase SQL Editor.
--
-- Most admin powers already exist through is_admin() in earlier policies and functions
-- (see every profile, edit any item, review any claim). This adds the two missing ones.

-- Dispute help: an admin can delete wrong-answer claims to give a real owner more tries.
grant delete on public.claims to authenticated;
create policy claims_admin_delete on public.claims for delete to authenticated
  using (public.is_admin());

-- When an admin deletes a report, they can also delete its photo.
create policy item_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and public.is_admin());
