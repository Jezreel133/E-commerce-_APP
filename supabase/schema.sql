-- Supabase Schema for Cozi E-Commerce Furniture App
-- Shared Database Setup for User and Admin sides

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Create Profiles Table (Linked to Supabase Auth.users)
create table public.profiles (
    id uuid references auth.users(id) on delete cascade primary key,
    username text unique,
    full_name text,
    avatar_url text,
    mobile_number text,
    address text,
    role text not null default 'user' check (role in ('user', 'admin')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Profiles
alter table public.profiles enable row level security;

-- 2. Create Categories Table
create table public.categories (
    id uuid default gen_random_uuid() primary key,
    name text unique not null,
    image_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Categories
alter table public.categories enable row level security;

-- 3. Create Furniture Items Table
create table public.furniture_items (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    price numeric not null check (price >= 0),
    description text,
    category_id uuid references public.categories(id) on delete set null,
    image_url text,
    is_visible boolean default true not null,
    colors text[] default '{}'::text[] not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Furniture Items
alter table public.furniture_items enable row level security;

-- 4. Create Cart Table
create table public.cart (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    furniture_id uuid references public.furniture_items(id) on delete cascade not null,
    quantity integer not null check (quantity > 0),
    color text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Cart
alter table public.cart enable row level security;

-- 5. Create Admin Logs Table
create table public.admin_logs (
    id uuid default gen_random_uuid() primary key,
    admin_id uuid references public.profiles(id) on delete set null,
    action text not null,
    details jsonb default '{}'::jsonb not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Admin Logs
alter table public.admin_logs enable row level security;

-- =========================================================================
-- Helper Functions & Trigger Definitions
-- =========================================================================

-- Function to check if the current user is an Admin
create or replace function public.is_admin()
returns boolean security definer as $$
begin
    return exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'admin'
    );
end;
$$ language plpgsql;

-- Trigger Function to Automatically Create User Profile on Auth Signup
create or replace function public.handle_new_user()
returns trigger security definer as $$
declare
    default_role text := 'user';
begin
    -- Auto-assign admin role if email matches @coziadmin.com for testing/admin setup
    if new.email like '%@coziadmin.com' then
        default_role := 'admin';
    end if;

    insert into public.profiles (id, username, full_name, avatar_url, role)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
        coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        coalesce(new.raw_user_meta_data->>'avatar_url', ''),
        default_role
    );
    return new;
end;
$$ language plpgsql;

-- Bind handle_new_user Trigger to auth.users
create or replace trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

-- Trigger Function to Update updated_at column on Furniture Table
create or replace function public.handle_update_timestamp()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create or replace trigger update_furniture_items_timestamp
    before update on public.furniture_items
    for each row execute procedure public.handle_update_timestamp();

-- =========================================================================
-- Row Level Security (RLS) Policies
-- =========================================================================

-- Profiles Policies
create policy "Users can view and update own profile." on public.profiles
    for all using (auth.uid() = id);

create policy "Admins can view all profiles." on public.profiles
    for select using (public.is_admin());

create policy "Admins can update all profiles." on public.profiles
    for update using (public.is_admin());

-- Categories Policies
create policy "Allow public/authenticated read access to categories." on public.categories
    for select using (true);

create policy "Admins have full CRUD access to categories." on public.categories
    for all using (public.is_admin());

-- Furniture Items Policies
create policy "Users can read visible furniture items." on public.furniture_items
    for select using (is_visible = true);

create policy "Admins have select access to all furniture items." on public.furniture_items
    for select using (public.is_admin());

create policy "Admins have full write access to furniture items." on public.furniture_items
    for all using (public.is_admin());

-- Cart Policies
create policy "Users can perform CRUD operations on their own cart." on public.cart
    for all using (auth.uid() = user_id);

-- Admin Logs Policies
create policy "Admins can perform all operations on admin logs." on public.admin_logs
    for all using (public.is_admin());

-- =========================================================================
-- Seed Data (Pre-populate default categories and some initial items)
-- =========================================================================

-- Categories Seed Data
insert into public.categories (name, image_url) values 
('Living Room', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=500'),
('Bedroom', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500'),
('Workspace', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=500'),
('Dining', 'https://images.unsplash.com/photo-1617806118233-18e1db207f62?w=500')
on conflict (name) do nothing;
