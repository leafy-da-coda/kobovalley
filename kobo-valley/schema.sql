-- Run once in the Supabase SQL editor.
create table public.farms (
  code uuid primary key,
  data jsonb not null check (pg_column_size(data) < 20000),
  updated_at timestamptz not null default now()
);
alter table public.farms enable row level security;  -- no policies: no direct access

create function public.new_code() returns uuid
language sql security definer set search_path = '' as
$$ select gen_random_uuid() $$;

create function public.save_farm(p_code uuid, p_data jsonb) returns void
language sql security definer set search_path = '' as
$$ insert into public.farms (code, data) values (p_code, p_data)
   on conflict (code) do update set data = excluded.data, updated_at = now() $$;

create function public.load_farm(p_code uuid) returns jsonb
language sql security definer set search_path = '' as
$$ select data from public.farms where code = p_code $$;

grant execute on function public.new_code(), public.save_farm(uuid, jsonb), public.load_farm(uuid) to anon;
