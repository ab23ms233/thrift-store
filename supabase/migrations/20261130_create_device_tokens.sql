-- Device registrations used by the future push-notification delivery service.
-- This migration only creates storage and authorization; it does not deliver push messages.

create table if not exists public.device_tokens (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    token text not null unique,
    platform text not null default 'android'
        check (platform in ('android', 'ios', 'web')),
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists device_tokens_user_id_idx
    on public.device_tokens (user_id);

alter table public.device_tokens enable row level security;

-- Keep the table inaccessible to anonymous and other public roles. RLS below
-- further restricts authenticated access to rows owned by the current user.
revoke all on table public.device_tokens from anon, public;
grant select, insert, update, delete on table public.device_tokens to authenticated;

create policy "Users can view their own device tokens"
    on public.device_tokens
    for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "Users can register their own device tokens"
    on public.device_tokens
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Users can update their own device tokens"
    on public.device_tokens
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

create policy "Users can delete their own device tokens"
    on public.device_tokens
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);

create or replace function public.set_device_tokens_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    new.updated_at = timezone('utc', now());
    return new;
end;
$$;

drop trigger if exists set_device_tokens_updated_at on public.device_tokens;

create trigger set_device_tokens_updated_at
before update on public.device_tokens
for each row
execute function public.set_device_tokens_updated_at();

