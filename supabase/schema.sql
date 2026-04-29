-- ANONYMA SUPABASE SCHEMA
-- Optimized for PostgreSQL on Supabase

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. TABLES

-- Profiles table (Extends Supabase Auth)
create table public.profiles (
    id uuid references auth.users on delete cascade primary key,
    username text unique not null,
    display_name text,
    avatar_seed text,
    avatar_style text default 'adventurer',
    bio text,
    role text default 'student' check (role in ('student', 'teacher', 'admin')),
    push_token text,
    is_banned boolean default false,
    created_at timestamptz default now()
);

-- Posts table
create table public.posts (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references public.profiles(id) on delete cascade not null,
    content text,
    image_url text,
    post_type text default 'thought' check (post_type in ('thought', 'quote', 'journey')),
    like_count int default 0,
    comment_count int default 0,
    is_deleted boolean default false,
    created_at timestamptz default now()
);

-- Comments table
create table public.comments (
    id uuid primary key default uuid_generate_v4(),
    post_id uuid references public.posts(id) on delete cascade not null,
    user_id uuid references public.profiles(id) on delete cascade not null,
    content text not null,
    created_at timestamptz default now()
);

-- Likes table
create table public.likes (
    id uuid primary key default uuid_generate_v4(),
    post_id uuid references public.posts(id) on delete cascade not null,
    user_id uuid references public.profiles(id) on delete cascade not null,
    unique(post_id, user_id)
);

-- Questions table
create table public.questions (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references public.profiles(id) on delete cascade not null,
    title text not null,
    body text,
    tag text,
    answer_count int default 0,
    is_resolved boolean default false,
    created_at timestamptz default now()
);

-- Answers table
create table public.answers (
    id uuid primary key default uuid_generate_v4(),
    question_id uuid references public.questions(id) on delete cascade not null,
    user_id uuid references public.profiles(id) on delete cascade not null,
    content text not null,
    upvote_count int default 0,
    is_best_answer boolean default false,
    created_at timestamptz default now()
);

-- Conversations table
create table public.conversations (
    id uuid primary key default uuid_generate_v4(),
    participant_one uuid references public.profiles(id) not null,
    participant_two uuid references public.profiles(id) not null,
    last_message text,
    last_message_at timestamptz,
    created_at timestamptz default now()
);

-- Messages table
create table public.messages (
    id uuid primary key default uuid_generate_v4(),
    conversation_id uuid references public.conversations(id) on delete cascade not null,
    sender_id uuid references public.profiles(id) on delete cascade not null,
    content text not null,
    is_read boolean default false,
    created_at timestamptz default now()
);

-- Reports table
create table public.reports (
    id uuid primary key default uuid_generate_v4(),
    reporter_id uuid references public.profiles(id) not null,
    reported_user_id uuid references public.profiles(id) not null,
    report_type text check (report_type in ('post', 'message', 'comment')),
    content_id uuid not null,
    reason text,
    full_context jsonb,
    status text default 'pending' check (status in ('pending', 'reviewed', 'resolved')),
    created_at timestamptz default now()
);

-- Blocks table
create table public.blocks (
    id uuid primary key default uuid_generate_v4(),
    blocker_id uuid references public.profiles(id) not null,
    blocked_id uuid references public.profiles(id) not null,
    unique(blocker_id, blocked_id)
);

-- Notifications table
create table public.notifications (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references public.profiles(id) on delete cascade not null,
    type text check (type in ('like', 'comment', 'dm', 'answer', 'report_resolved', 'warning')),
    content text,
    is_read boolean default false,
    reference_id uuid,
    created_at timestamptz default now()
);

-- Journey Posts table
create table public.journey_posts (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references public.profiles(id) on delete cascade not null,
    title text not null,
    body text,
    milestone_date date,
    image_url text,
    created_at timestamptz default now()
);

-- Admin Logs table
create table public.admin_logs (
    id uuid primary key default uuid_generate_v4(),
    admin_id uuid references public.profiles(id) not null,
    action text,
    target_user_id uuid references public.profiles(id),
    notes text,
    created_at timestamptz default now()
);

-- 3. INDEXES
create index idx_posts_user_id on public.posts(user_id);
create index idx_comments_post_id on public.comments(post_id);
create index idx_likes_post_id on public.likes(post_id);
create index idx_questions_user_id on public.questions(user_id);
create index idx_answers_question_id on public.answers(question_id);
create index idx_messages_conversation_id on public.messages(conversation_id);
create index idx_notifications_user_id on public.notifications(user_id);

-- 4. ROW LEVEL SECURITY (RLS)

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.notifications enable row level security;
alter table public.journey_posts enable row level security;
alter table public.admin_logs enable row level security;

-- Profiles Policies
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

-- Posts Policies
create policy "Posts are viewable by everyone if not deleted." on public.posts for select using (is_deleted = false);
create policy "Users can insert their own posts." on public.posts for insert with check (auth.uid() = user_id);
create policy "Users can update/delete their own posts." on public.posts for all using (auth.uid() = user_id);

-- Comments Policies
create policy "Comments are viewable by everyone." on public.comments for select using (true);
create policy "Users can insert their own comments." on public.comments for insert with check (auth.uid() = user_id);

-- Likes Policies
create policy "Likes are viewable by everyone." on public.likes for select using (true);
create policy "Users can manage their own likes." on public.likes for all using (auth.uid() = user_id);

-- Conversations Policies (Participants only)
create policy "Participants can view their conversations." on public.conversations for select using (auth.uid() = participant_one or auth.uid() = participant_two);

-- Messages Policies (Participants only)
create policy "Participants can view messages." on public.messages for select using (
    exists (
        select 1 from public.conversations
        where id = conversation_id and (participant_one = auth.uid() or participant_two = auth.uid())
    )
);
create policy "Participants can send messages." on public.messages for insert with check (
    exists (
        select 1 from public.conversations
        where id = conversation_id and (participant_one = auth.uid() or participant_two = auth.uid())
    ) and auth.uid() = sender_id
);

-- Reports Policies
create policy "Users can submit reports." on public.reports for insert with check (auth.uid() = reporter_id);
create policy "Only admins can view reports." on public.reports for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- Blocks Policies
create policy "Users can manage their own blocks." on public.blocks for all using (auth.uid() = blocker_id);

-- Notifications Policies
create policy "Users can view their own notifications." on public.notifications for select using (auth.uid() = user_id);

-- Admin Logs Policies
create policy "Only admins can manage admin logs." on public.admin_logs for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- Journey Posts Policies
create policy "Journey posts are viewable by everyone." on public.journey_posts for select using (true);
create policy "Users can manage their own journey posts." on public.journey_posts for all using (auth.uid() = user_id);

-- 5. STORAGE BUCKETS
-- (Note: These need to be created via SQL or Dashboard)
insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;

-- Storage Policies (Post Images)
create policy "Post images are publicly accessible" on storage.objects for select using (bucket_id = 'post-images');
create policy "Users can upload post images" on storage.objects for insert with check (bucket_id = 'post-images' and auth.role() = 'authenticated');

-- Storage Policies (Avatars)
create policy "Avatars are publicly accessible" on storage.objects for select using (bucket_id = 'avatars');
create policy "Users can upload avatars" on storage.objects for insert with check (bucket_id = 'avatars' and auth.role() = 'authenticated');

-- 6. FUNCTIONS & TRIGGERS

-- Function to handle like count updates
create or replace function public.handle_post_like()
returns trigger as $$
begin
    if (TG_OP = 'INSERT') then
        update public.posts set like_count = like_count + 1 where id = new.post_id;
    elsif (TG_OP = 'DELETE') then
        update public.posts set like_count = like_count - 1 where id = old.post_id;
    end if;
    return null;
end;
$$ language plpgsql security definer;

-- Trigger for likes
create trigger on_like_added_or_removed
    after insert or delete on public.likes
    for each row execute procedure public.handle_post_like();

-- Function to handle comment count updates
create or replace function public.handle_post_comment()
returns trigger as $$
begin
    if (TG_OP = 'INSERT') then
        update public.posts set comment_count = comment_count + 1 where id = new.post_id;
    elsif (TG_OP = 'DELETE') then
        update public.posts set comment_count = comment_count - 1 where id = old.post_id;
    end if;
    return null;
end;
$$ language plpgsql security definer;

-- Trigger for comments
create trigger on_comment_added_or_removed
    after insert or delete on public.comments
    for each row execute procedure public.handle_post_comment();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.profiles (id, username, display_name)
    values (new.id, new.email, new.raw_user_meta_data->>'display_name');
    return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
-- create trigger on_auth_user_created
--     after insert on auth.users
--     for each row execute procedure public.handle_new_user();
