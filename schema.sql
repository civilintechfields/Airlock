-- Airlock database schema. The app also creates this automatically on first request,
-- so running it by hand is optional. Safe to run more than once.

create table if not exists al_users(id serial primary key,email text unique not null,pw text not null,verified boolean not null default false,verify_hash text,reset_hash text,reset_exp timestamptz,totp text,totp_pending text,recovery jsonb not null default '[]'::jsonb,failed int not null default 0,locked_until timestamptz,created_at timestamptz not null default now());

create table if not exists al_items(id serial primary key,owner_id int not null references al_users(id) on delete cascade,keyholder_id int references al_users(id),title text not null,enc text not null,kind text not null default 'text',mode text not null default 'vault',unlock_at timestamptz,preset text not null default 'standard',cooldown_min int not null default 1440,checkins int not null default 0,gap_min int not null default 120,window_min int not null default 240,reflect boolean not null default false,extras int not null default 0,rotate_due boolean not null default false,delete_after timestamptz,pend_preset text,pend_at timestamptz,notified boolean not null default false,created_at timestamptz not null default now());

create table if not exists al_requests(id serial primary key,item_id int not null references al_items(id) on delete cascade,status text not null default 'active',started_at timestamptz not null default now(),phrase_at timestamptz,reveal_until timestamptz,approved_at timestamptz,checkins_done int not null default 0,last_checkin_at timestamptz not null default now(),reflection text,reminded_at timestamptz,extras jsonb not null default '[]'::jsonb);

create index if not exists al_items_owner on al_items(owner_id);

create index if not exists al_items_kh on al_items(keyholder_id);

create unique index if not exists al_req_one_active on al_requests(item_id) where status='active';
