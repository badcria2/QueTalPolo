-- Quote-only data: no stock, sales, customer history, or inventory prices.
create table if not exists public.quote_catalog (
  id uuid primary key default gen_random_uuid(),
  modelo text not null check (length(btrim(modelo)) > 0),
  gramaje text not null check (length(btrim(gramaje)) > 0),
  corte text not null check (length(btrim(corte)) > 0),
  color text not null check (length(btrim(color)) > 0),
  talla text not null check (length(btrim(talla)) > 0),
  costo numeric(12, 2) not null check (costo >= 0),
  created_at timestamptz not null default now()
);

create unique index if not exists quote_catalog_variant_key
  on public.quote_catalog (
    lower(btrim(modelo)),
    lower(btrim(gramaje)),
    lower(btrim(corte)),
    lower(btrim(color)),
    lower(btrim(talla))
  );

create table if not exists public.quote_pricing_settings (
  id smallint primary key default 1 check (id = 1),
  dtf_meter_cost numeric(12, 2) not null check (dtf_meter_cost >= 0),
  roll_width_cm numeric(8, 2) not null check (roll_width_cm > 0),
  waste_percent numeric(6, 2) not null check (waste_percent >= 0),
  commission_percent numeric(6, 2) not null check (commission_percent >= 0),
  margin_percent numeric(6, 2) not null check (margin_percent >= 0),
  labor_cost numeric(12, 2) not null check (labor_cost >= 0),
  packaging_cost numeric(12, 2) not null check (packaging_cost >= 0),
  other_cost numeric(12, 2) not null check (other_cost >= 0),
  check (margin_percent + commission_percent < 100)
);

alter table public.quote_catalog enable row level security;
alter table public.quote_pricing_settings enable row level security;

drop policy if exists quote_catalog_read_authenticated on public.quote_catalog;
create policy quote_catalog_read_authenticated
  on public.quote_catalog for select to authenticated using (true);

drop policy if exists quote_pricing_settings_read_authenticated on public.quote_pricing_settings;
create policy quote_pricing_settings_read_authenticated
  on public.quote_pricing_settings for select to authenticated using (true);

revoke all on table public.quote_catalog from anon, authenticated;
revoke all on table public.quote_pricing_settings from anon, authenticated;
grant select on table public.quote_catalog to authenticated;
grant select on table public.quote_pricing_settings to authenticated;
