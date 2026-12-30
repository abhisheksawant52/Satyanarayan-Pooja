create table if not exists public.godrej_nest_pooja_2027_expenses (
  id bigint generated always as identity primary key,
  description text not null check (length(trim(description)) between 1 and 120),
  amount_paise bigint not null check (amount_paise between 1 and 9999999999),
  spent_on date not null,
  created_at timestamptz not null default now()
);
alter table public.godrej_nest_pooja_2027_expenses enable row level security;
revoke all on public.godrej_nest_pooja_2027_expenses from anon, authenticated;
grant select, insert, delete on public.godrej_nest_pooja_2027_expenses to service_role;
grant usage, select on sequence public.godrej_nest_pooja_2027_expenses_id_seq to service_role;
notify pgrst, 'reload schema';
