-- WEALTHFLOW SUPABASE SCHEMA
-- Copy and paste this script into your Supabase SQL Editor and click "Run" to set up your database tables!

-- -------------------------------------------------------------
-- 1. Create Profiles Table (Stores user subscription status)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    is_pro BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile (e.g. key redemption)" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- -------------------------------------------------------------
-- 2. Create Transactions Table (Stores financial records)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    description TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS on transactions
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Transactions Policies
CREATE POLICY "Users can view their own transactions" 
ON public.transactions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transactions" 
ON public.transactions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own transactions" 
ON public.transactions FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transactions" 
ON public.transactions FOR DELETE 
USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 3. Create Activation Keys Table (For TNG registration keys)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activation_keys (
    key TEXT PRIMARY KEY,
    is_used BOOLEAN DEFAULT FALSE,
    used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    used_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS on activation_keys
ALTER TABLE public.activation_keys ENABLE ROW LEVEL SECURITY;

-- Policies for activation_keys
-- Authenticated users can select keys (to check if a key exists)
CREATE POLICY "Authenticated users can read keys to check validity" 
ON public.activation_keys FOR SELECT 
TO authenticated
USING (TRUE);

-- Authenticated users can update keys (to redeem them)
CREATE POLICY "Authenticated users can update key status to redeem" 
ON public.activation_keys FOR UPDATE 
TO authenticated
USING (is_used = FALSE);

-- -------------------------------------------------------------
-- 4. Automation: Create Profile on User Sign Up
-- -------------------------------------------------------------
-- This trigger automatically creates a profile row whenever a new user registers via Supabase Auth.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, is_pro)
  VALUES (new.id, new.email, FALSE);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger definition
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
