create table if not exists public.godrej_nest_pooja_2027_diyas (
  visitor_id uuid primary key
);
alter table public.godrej_nest_pooja_2027_diyas enable row level security;
revoke all on public.godrej_nest_pooja_2027_diyas from public, anon, authenticated;
grant select, insert on public.godrej_nest_pooja_2027_diyas to service_role;

create or replace function public.pooja_2027_diya_count(visitor uuid default null)
returns bigint language plpgsql security invoker set search_path = '' as $$
begin
  if visitor is not null then
    insert into public.godrej_nest_pooja_2027_diyas (visitor_id)
    values (visitor) on conflict do nothing;
  end if;
  return (select count(*) from public.godrej_nest_pooja_2027_diyas);
end;
$$;
revoke execute on function public.pooja_2027_diya_count(uuid) from public, anon, authenticated;
grant execute on function public.pooja_2027_diya_count(uuid) to service_role;
notify pgrst, 'reload schema';
