create table public.scopes(
    id     text primary key, -- stable code for reference in the permission matrix and ceilings
    rank   smallint not null unique,  -- narrowest  (0) to widest, compare by this
    label  text not null unique check (char_length(trim(label)) between 2 and 50) -- display name
);

alter table public.scopes enable row level security;
revoke all on public.scopes from public, anon, authenticated;  
grant select on public.scopes to authenticated;

create policy "authenticated users can read scopes" on public.scopes
    for select 
    to authenticated
    using (true);

insert into public.scopes (id, rank, label) values
    ('none', 0, 'None'),
    ('own', 1, 'Own'),
    ('assigned_courses', 2, 'Assigned courses'),
    ('tenant', 3, 'Tenant');