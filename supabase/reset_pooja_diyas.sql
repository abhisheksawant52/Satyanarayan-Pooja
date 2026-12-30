-- One-time reset only. This removes all 2027 diya entries.
begin;
truncate table public.godrej_nest_pooja_2027_diyas restrict;
select count(*) as diya_count_after_reset from public.godrej_nest_pooja_2027_diyas;
commit;
