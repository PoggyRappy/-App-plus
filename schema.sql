-- Database Schema for Keeping Accounts App

-- Enable RLS
-- alter table auth.users enable row level security; -- usually enabled by default

-- Create tables

-- Categories
create table public.categories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  name text not null,
  type text not null check (type in ('expense', 'income')),
  is_default boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Transactions
create table public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  amount numeric not null,
  currency text not null default 'TWD',
  category text not null,
  date date not null,
  description text,
  type text not null check (type in ('EXPENSE', 'INCOME')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Budget
create table public.budget (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  amount numeric not null default 0,
  month text not null, -- Format 'YYYY-MM'
  unique(user_id, month)
);

-- RLS Policies
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budget enable row level security;

-- Categories
create policy "Users can view their own categories" on public.categories
  for select using (auth.uid() = user_id);

create policy "Users can insert their own categories" on public.categories
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own categories" on public.categories
  for update using (auth.uid() = user_id);

create policy "Users can delete their own categories" on public.categories
  for delete using (auth.uid() = user_id);

-- Transactions
create policy "Users can view their own transactions" on public.transactions
  for select using (auth.uid() = user_id);

create policy "Users can insert their own transactions" on public.transactions
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own transactions" on public.transactions
  for update using (auth.uid() = user_id);

create policy "Users can delete their own transactions" on public.transactions
  for delete using (auth.uid() = user_id);

-- Budget
create policy "Users can view their own budget" on public.budget
  for select using (auth.uid() = user_id);

create policy "Users can insert their own budget" on public.budget
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own budget" on public.budget
  for update using (auth.uid() = user_id);
