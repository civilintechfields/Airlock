// Every statement is idempotent: it creates what is missing and upgrades existing production data in place.
export const DDL=[
`create table if not exists air_users(id serial primary key,username text unique not null,pw text not null,kcode text unique not null,totp text,totp_pending text,recovery jsonb not null default '[]'::jsonb,failed int not null default 0,locked_until timestamptz,ip_hash text,created_at timestamptz not null default now())`,
`create table if not exists air_items(id serial primary key,owner_id int not null references air_users(id) on delete cascade,keyholder_id int references air_users(id),title text not null,enc text not null,kind text not null default 'text',mode text not null default 'vault',unlock_at timestamptz,preset text not null default 'standard',cooldown_min int not null default 1440,checkins int not null default 0,gap_min int not null default 120,window_min int not null default 240,reflect boolean not null default false,extras int not null default 0,rotate_due boolean not null default false,delete_after timestamptz,pend_preset text,pend_at timestamptz,notified boolean not null default false,created_at timestamptz not null default now())`,
`create table if not exists air_requests(id serial primary key,item_id int not null references air_items(id) on delete cascade,status text not null default 'active',started_at timestamptz not null default now(),phrase_at timestamptz,reveal_until timestamptz,approved_at timestamptz,checkins_done int not null default 0,last_checkin_at timestamptz not null default now(),reflection text,reminded_at timestamptz,extras jsonb not null default '[]'::jsonb)`,
`alter table air_items add column if not exists rotate boolean not null default true`,
`alter table air_items add column if not exists rotate_off_at timestamptz`,
`create index if not exists air_items_owner on air_items(owner_id)`,
`create index if not exists air_items_kh on air_items(keyholder_id)`,
`create unique index if not exists air_req_one_active on air_requests(item_id) where status='active'`,
`create index if not exists air_users_ip on air_users(ip_hash,created_at)`,
`alter table air_items add column if not exists rotate boolean not null default true`,
`alter table air_items add column if not exists rot_off_at timestamptz`,
`update air_items set rotate=false,rotate_due=false where kind='photo' and (rotate or rotate_due)`
];

// Data fixes for databases that already hold production data. Idempotent: safe on every start.
export const MIGRATE=[
`update air_items set rotate_due=false where kind='photo' and rotate_due`,
`update air_items set rotate=false where kind='photo' and rotate`
];
