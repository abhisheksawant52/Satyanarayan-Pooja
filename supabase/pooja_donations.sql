create table if not exists public.godrej_nest_pooja_2027_donations (
  id bigint generated always as identity primary key,
  family_name text not null check (length(trim(family_name)) between 1 and 100),
  wing text not null check (length(trim(wing)) between 1 and 20),
  flat_number text not null check (length(trim(flat_number)) between 1 and 20),
  contact_whatsapp text not null check (contact_whatsapp ~ '^[6-9][0-9]{9}$'),
  amount_paise bigint not null check (amount_paise between 1 and 9999999999),
  payment_at timestamptz not null,
  payment_status text not null default 'pending' check (payment_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  constraint pooja_donation_repeat unique(contact_whatsapp, amount_paise, payment_at)
);
alter table public.godrej_nest_pooja_2027_donations
  add column if not exists family_member_count integer check (family_member_count between 0 and 50),
  add column if not exists coupon_code text unique,
  add column if not exists coupon_token text unique,
  add column if not exists coupon_sent_at timestamptz;
alter table public.godrej_nest_pooja_2027_donations enable row level security;
revoke all on public.godrej_nest_pooja_2027_donations from anon, authenticated;
grant select, insert, update on public.godrej_nest_pooja_2027_donations to service_role;
grant usage, select on sequence public.godrej_nest_pooja_2027_donations_id_seq to service_role;
notify pgrst, 'reload schema';
