-- =============================================================
-- Kanban - criação das tabelas no Supabase (PostgreSQL)
--
-- Tabelas:
--   colunas: os blocos do quadro (Planejamento, A Fazer, ...)
--   tarefas: as atividades, cada uma ligada a um bloco por coluna_id
--
-- Como rodar: no painel do Supabase, abra SQL Editor > New query,
-- cole este arquivo inteiro e clique em Run.
--
-- Pode rodar mais de uma vez: só cria o que ainda não existe
-- e só insere os dados iniciais se ainda não estiverem lá.
-- =============================================================

create table if not exists colunas (
    id    text primary key default gen_random_uuid()::text,
    nome  text not null check (char_length(nome) between 1 and 40),
    ordem integer not null
);

create table if not exists tarefas (
    id           text primary key default gen_random_uuid()::text,
    titulo       text not null check (char_length(titulo) between 1 and 120),
    descricao    text check (char_length(descricao) <= 1000),
    data_entrega date,
    prioridade   text not null check (prioridade in ('Baixa', 'Média', 'Alta')),
    coluna_id    text not null references colunas (id)  -- não deixa apagar um bloco que ainda tem atividades
);

-- Deixam rápidas as buscas "atividades de um bloco" e "blocos em ordem"
create index if not exists tarefas_coluna_id_idx on tarefas (coluna_id);
create index if not exists colunas_ordem_idx on colunas (ordem);

-- Fecha as tabelas para a API pública do Supabase (chave anon).
-- O Spring conecta como dono das tabelas (usuário postgres) e continua com acesso normal.
alter table colunas enable row level security;
alter table tarefas enable row level security;

-- ---------- Dados iniciais ----------
insert into colunas (id, nome, ordem) values
    ('planejamento', 'Planejamento', 1),
    ('a-fazer',      'A Fazer',      2),
    ('fazendo',      'Fazendo',      3),
    ('em-revisao',   'Em Revisão',   4),
    ('para-ajustes', 'Para Ajustes', 5),
    ('concluido',    'Concluído',    6)
on conflict (id) do nothing;

insert into tarefas (titulo, descricao, data_entrega, prioridade, coluna_id)
select 'Desenvolver Landing Page', 'Desenvolver a LP para o novo produto.', date '2024-06-20', 'Alta', 'planejamento'
where not exists (select 1 from tarefas);

-- Conferência: deve mostrar 6 blocos e pelo menos 1 atividade
select
    (select count(*) from colunas) as blocos,
    (select count(*) from tarefas) as atividades;
