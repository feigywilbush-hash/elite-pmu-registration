-- Elite PMU: card payment through PayPlus. Run once after 8-judge-photo.sql, before the payplus function is deployed.
-- Only the server function (supabase/functions/payplus) may call these; a contestant can never mark herself as paid.
begin;
-- One row for each payment page that was opened. Managers can read it, to match a charge with a registration.
create table public.card_payments (
  page_uid   text primary key,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  amount     integer not null,
  test       boolean not null default false,
  created_at timestamptz not null default now(),
  tx_uid     text unique,
  paid_at    timestamptz
);
create index on public.card_payments (registration_id, created_at desc);
alter table public.card_payments enable row level security;
revoke all on public.card_payments from anon, authenticated;
grant select on public.card_payments to authenticated;
create policy "managers read card payments" on public.card_payments for select to authenticated using ((select public.has_role('admin')));

-- What is needed to open a payment page, and the pages still waiting for an answer (newest first).
create function public.card_state(uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('reg', r.id, 'ser', r.ser, 'amount', r.amount, 'name', r.first_name || ' ' || r.last_name, 'email', r.email,
    'phone', r.phone, 'paid', r.pay_status = 'paid',
    'closed', now() > public.closes_at() or (select published_at is not null from public.contest),
    'recent', (select count(*) from public.card_payments p where p.registration_id = r.id and p.created_at > now() - interval '1 hour'),
    'pages', coalesce((select jsonb_agg(x.page_uid) from (select p.page_uid from public.card_payments p where p.registration_id = r.id
       and p.paid_at is null and p.created_at > now() - interval '2 days' order by p.created_at desc limit 5) x), '[]'))
  from public.registrations r where r.user_id = uid
$$;

create function public.card_opened(reg uuid, page text, is_test boolean) returns void
language sql security definer set search_path = '' as $$
  insert into public.card_payments (page_uid, registration_id, amount, test) select page, r.id, r.amount, is_test from public.registrations r where r.id = reg
$$;

-- Called after PayPlus itself confirmed the charge. The sum must be the one the page was opened with. A repeated call changes nothing.
create function public.card_confirm(page text, tx text, paid numeric, currency text, is_test boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.card_payments;
begin
  select * into p from public.card_payments where page_uid = page for update;
  if p.page_uid is null then raise exception 'unknown page'; end if;
  if p.paid_at is not null then return true; end if;
  if coalesce(tx, '') = '' or paid is distinct from p.amount or currency is distinct from 'ILS' or is_test is distinct from p.test then
    raise exception 'payment does not match'; end if;
  update public.card_payments set tx_uid = tx, paid_at = now() where page_uid = page;
  update public.registrations set pay_status = 'paid', pay_method = 'card', approved_by = 'payplus', approved_at = now()
    where id = p.registration_id and pay_status <> 'paid';
  return true;
end $$;

revoke execute on function public.card_state(uuid), public.card_opened(uuid, text, boolean),
  public.card_confirm(text, text, numeric, text, boolean) from public, anon, authenticated;
grant execute on function public.card_state(uuid), public.card_opened(uuid, text, boolean),
  public.card_confirm(text, text, numeric, text, boolean) to service_role;
commit;
