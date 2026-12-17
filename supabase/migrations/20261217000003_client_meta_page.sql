-- A client can be linked to the Facebook Page its campaigns advertise, so the
-- Add campaign dialog picks the right client by itself.
alter table public.clients
  add column if not exists meta_page_id text
    check (meta_page_id is null or meta_page_id ~ '^[0-9]{5,25}$');
create unique index if not exists clients_meta_page_id_key on public.clients (meta_page_id) where meta_page_id is not null;
