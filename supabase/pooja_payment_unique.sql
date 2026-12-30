create unique index if not exists godrej_nest_pooja_2027_payment_unique_idx
  on public.godrej_nest_pooja_2027_registrations
  (lower(regexp_replace(payment_reference, '[[:space:]-]+', '', 'g')))
  where payment_reference is not null;
