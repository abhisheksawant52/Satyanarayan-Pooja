create table if not exists public.godrej_nest_pooja_2027_flowers (
  visitor_id uuid not null,
  flower text not null check (flower in ('rose','lotus','marigold')),
  primary key (visitor_id, flower)
);
alter table public.godrej_nest_pooja_2027_flowers enable row level security;
revoke all on public.godrej_nest_pooja_2027_flowers from public, anon, authenticated;
grant select, insert on public.godrej_nest_pooja_2027_flowers to service_role;

create or replace function public.pooja_2027_flower_count(visitor uuid, kind text)
returns bigint language plpgsql security invoker set search_path = '' as $$
begin
  if visitor is not null then
    insert into public.godrej_nest_pooja_2027_flowers (visitor_id, flower)
    values (visitor, kind) on conflict do nothing;
  end if;
  return (select count(*) from public.godrej_nest_pooja_2027_flowers);
end;
$$;
revoke execute on function public.pooja_2027_flower_count(uuid,text) from public, anon, authenticated;
grant execute on function public.pooja_2027_flower_count(uuid,text) to service_role;
notify pgrst, 'reload schema';
