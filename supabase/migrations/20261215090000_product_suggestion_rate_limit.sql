-- Keeps one short-lived request counter per user for product suggestions.
-- No product or image data is stored in this table.
create table public.product_suggestion_rate_limits (
    user_id uuid primary key references auth.users(id) on delete cascade,
    window_started_at timestamptz not null,
    request_count integer not null check (request_count between 1 and 6),
    updated_at timestamptz not null
);

create index product_suggestion_rate_limits_updated_at_idx
    on public.product_suggestion_rate_limits (updated_at);

alter table public.product_suggestion_rate_limits enable row level security;
revoke all on table public.product_suggestion_rate_limits from public, anon, authenticated, service_role;

create function public.consume_product_suggestion_rate_limit(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
    current_count integer;
    v_now timestamptz := clock_timestamp();
begin
    if p_user_id is null then
        return false;
    end if;

    -- Remove inactive counters opportunistically; the table contains no image
    -- or listing content and rows are otherwise limited to one per user.
    delete from public.product_suggestion_rate_limits
    where updated_at < v_now - interval '24 hours';

    insert into public.product_suggestion_rate_limits as existing (
        user_id, window_started_at, request_count, updated_at
    ) values (
        p_user_id, v_now, 1, v_now
    )
    on conflict (user_id) do update
    set window_started_at = case
            when existing.window_started_at <= v_now - interval '15 minutes' then v_now
            else existing.window_started_at
        end,
        request_count = case
            when existing.window_started_at <= v_now - interval '15 minutes' then 1
            else least(existing.request_count + 1, 6)
        end,
        updated_at = v_now
    returning request_count into current_count;

    return current_count <= 5;
end;
$$;

revoke all on function public.consume_product_suggestion_rate_limit(uuid) from public, anon, authenticated;
grant execute on function public.consume_product_suggestion_rate_limit(uuid) to service_role;
