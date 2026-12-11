-- ⚠️ MIGRATION: Run this if the table already exists:
-- ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS tracker_type text DEFAULT 'monthly';

-- Create tables for Habit Tracker

CREATE TABLE public.habits (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users NOT NULL,
  name text NOT NULL,
  description text,
  color text DEFAULT '#06b6d4', -- default cyan-500
  target integer DEFAULT 1,
  tracker_type text DEFAULT 'monthly', -- 'monthly' | 'weekly' | 'daily'
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.habit_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  habit_id uuid REFERENCES public.habits ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users NOT NULL,
  date date NOT NULL,
  completed boolean DEFAULT false,
  UNIQUE(habit_id, date)
);

-- Enable RLS
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

-- Create Policies for Habits
CREATE POLICY "Users can create their own habits."
  ON public.habits FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own habits."
  ON public.habits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own habits."
  ON public.habits FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habits."
  ON public.habits FOR DELETE
  USING (auth.uid() = user_id);

-- Create Policies for Habit Logs
CREATE POLICY "Users can create their own habit logs."
  ON public.habit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own habit logs."
  ON public.habit_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own habit logs."
  ON public.habit_logs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habit logs."
  ON public.habit_logs FOR DELETE
  USING (auth.uid() = user_id);
