-- Portal de RH da Fast Tennis Santa Rosa
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez, num projeto novo).
--
-- Regras de acesso:
--   * Administrador (e-mail na tabela admins): lê e altera tudo.
--   * Colaborador (e-mail na tabela funcionarios): só lê os próprios recibos.
--   * Qualquer outro e-mail: não consegue nem criar login.

-- ---------------------------------------------------------------- tabelas

create table public.admins (
  email text primary key check (email = lower(email))
);

create table public.funcionarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text unique check (email = lower(email)),
  cargo text,
  tipo_contrato text not null default 'CLT'
    check (tipo_contrato in ('CLT', 'Temporário', 'Estágio', 'PJ', 'Autônomo')),
  data_admissao date,
  data_desligamento date,
  ativo boolean not null default true,
  observacoes text,
  criado_em timestamptz not null default now()
);

create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  funcionario_id uuid not null references public.funcionarios(id) on delete cascade,
  tipo text not null,          -- Contrato, ASO, Documento pessoal, Atestado, Advertência, Outro...
  descricao text,
  arquivo_path text not null,  -- caminho no bucket "documentos"
  enviado_em timestamptz not null default now()
);

create table public.recibos (
  id uuid primary key default gen_random_uuid(),
  funcionario_id uuid not null references public.funcionarios(id) on delete cascade,
  competencia date not null check (extract(day from competencia) = 1), -- 1º dia do mês
  tipo text not null default 'Mensal'
    check (tipo in ('Mensal', 'Adiantamento', 'Férias', '13º - 1ª parcela', '13º - 2ª parcela', 'Rescisão', 'Outro')),
  arquivo_path text not null,  -- caminho no bucket "recibos": <funcionario_id>/<arquivo>
  publicado_em timestamptz not null default now(),
  visualizado_em timestamptz,
  unique (funcionario_id, competencia, tipo)
);

create table public.escalas (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  turno text not null,         -- ex.: "07h–12h", "12h–17h"
  funcionario_id uuid not null references public.funcionarios(id) on delete cascade,
  observacao text,
  unique (data, turno, funcionario_id)
);

create table public.horas_extras (
  id uuid primary key default gen_random_uuid(),
  funcionario_id uuid not null references public.funcionarios(id) on delete cascade,
  competencia date not null check (extract(day from competencia) = 1),
  data date not null,
  horas numeric(5,2) not null check (horas > 0),
  motivo text,
  enviado_contabilidade boolean not null default false,
  criado_em timestamptz not null default now()
);

create index on public.documentos (funcionario_id);
create index on public.recibos (funcionario_id, competencia desc);
create index on public.escalas (data);
create index on public.horas_extras (competencia, funcionario_id);

-- ---------------------------------------------------------------- funções

create or replace function public.email_atual() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where email = email_atual())
$$;

create or replace function public.meu_funcionario_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from funcionarios where email = email_atual() and ativo
$$;

-- O colaborador marca o recibo como visto sem poder alterar mais nada.
create or replace function public.marcar_recibo_visualizado(recibo_id uuid) returns void
language sql security definer set search_path = public as $$
  update recibos set visualizado_em = coalesce(visualizado_em, now())
  where id = recibo_id and funcionario_id = meu_funcionario_id()
$$;

-- Só deixa criar login quem estiver cadastrado como admin ou funcionário ativo.
create or replace function public.bloquear_email_desconhecido() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from admins where email = lower(new.email))
     and not exists (select 1 from funcionarios where email = lower(new.email) and ativo) then
    raise exception 'E-mail não autorizado';
  end if;
  return new;
end $$;

create trigger bloquear_email_desconhecido
  before insert on auth.users
  for each row execute function public.bloquear_email_desconhecido();

-- ---------------------------------------------------------------- RLS

alter table public.admins enable row level security;
alter table public.funcionarios enable row level security;
alter table public.documentos enable row level security;
alter table public.recibos enable row level security;
alter table public.escalas enable row level security;
alter table public.horas_extras enable row level security;

create policy "admin lê admins" on public.admins for select using (is_admin());

create policy "admin tudo" on public.funcionarios for all using (is_admin()) with check (is_admin());
create policy "colaborador vê a si mesmo" on public.funcionarios for select using (id = meu_funcionario_id());

create policy "admin tudo" on public.documentos for all using (is_admin()) with check (is_admin());

create policy "admin tudo" on public.recibos for all using (is_admin()) with check (is_admin());
create policy "colaborador vê os seus" on public.recibos for select using (funcionario_id = meu_funcionario_id());

create policy "admin tudo" on public.escalas for all using (is_admin()) with check (is_admin());
create policy "admin tudo" on public.horas_extras for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------- arquivos

insert into storage.buckets (id, name, public) values
  ('documentos', 'documentos', false),
  ('recibos', 'recibos', false)
on conflict (id) do nothing;

create policy "admin gerencia documentos" on storage.objects for all
  using (bucket_id = 'documentos' and public.is_admin())
  with check (bucket_id = 'documentos' and public.is_admin());

create policy "admin gerencia recibos" on storage.objects for all
  using (bucket_id = 'recibos' and public.is_admin())
  with check (bucket_id = 'recibos' and public.is_admin());

create policy "colaborador baixa os próprios recibos" on storage.objects for select
  using (
    bucket_id = 'recibos'
    and (storage.foldername(name))[1] = public.meu_funcionario_id()::text
  );
