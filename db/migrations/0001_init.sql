create extension if not exists btree_gist;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  client_name text not null,
  client_phone text not null,
  starts_at timestamptz not null,
  duration_minutes int not null check (duration_minutes between 30 and 480),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  exclude using gist (user_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
);

create index if not exists appointments_user_starts_idx on appointments (user_id, starts_at);

create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  attempted_at timestamptz not null default now()
);

create index if not exists login_attempts_ip_time_idx on login_attempts (ip, attempted_at);
