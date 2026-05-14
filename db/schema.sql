-- Supabase database schema for task tracking

create table if not exists boards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'Planned',
  created_at timestamptz not null default now()
);

insert into boards (title, position) values
  ('Ongoing', 0),
  ('Backlog', 1)
on conflict do nothing;

insert into tasks (board_id, title, description, status)
select id, 'Build AI pipeline', 'Design workspace boards and automation flows.', 'In progress' from boards where title = 'Ongoing'
on conflict do nothing;

insert into tasks (board_id, title, description, status)
select id, 'Deploy dataset', 'Connect Supabase schema and import records.', 'In review' from boards where title = 'Ongoing'
on conflict do nothing;

insert into tasks (board_id, title, description, status)
select id, 'Add analytics chart', 'Visualize progress and metrics by team.', 'Planned' from boards where title = 'Backlog'
on conflict do nothing;
