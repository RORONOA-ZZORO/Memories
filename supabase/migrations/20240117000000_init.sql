-- Create tables
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  name TEXT,
  department TEXT,
  year INTEGER,
  bio TEXT,
  profile_image TEXT,
  is_suspended BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  category TEXT CHECK (category IN ('advice', 'motivation', 'life', 'image')),
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.discussions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT CHECK (type IN ('department', 'college')) NOT NULL,
  department TEXT, -- NULL for college-wide
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  discussion_id UUID REFERENCES public.discussions(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT post_or_discussion CHECK ((post_id IS NOT NULL AND discussion_id IS NULL) OR (post_id IS NULL AND discussion_id IS NOT NULL))
);

CREATE TABLE public.follows (
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY (follower_id, following_id)
);

CREATE TABLE public.blocks (
  blocker_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  blocked_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE public.reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reason TEXT NOT NULL,
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  reported_user_id UUID REFERENCES public.profiles(id),
  post_id UUID REFERENCES public.posts(id),
  discussion_id UUID REFERENCES public.discussions(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Posts Policies
CREATE POLICY "Posts are viewable by everyone." ON public.posts FOR SELECT USING (
  NOT EXISTS (
    SELECT 1 FROM public.blocks 
    WHERE (blocker_id = author_id AND blocked_id = auth.uid()) 
    OR (blocker_id = auth.uid() AND blocked_id = author_id)
  )
);
CREATE POLICY "Users can insert their own posts." ON public.posts FOR INSERT WITH CHECK (
  auth.uid() = author_id AND 
  NOT (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
);
CREATE POLICY "Users can delete own posts." ON public.posts FOR DELETE USING (auth.uid() = author_id);

-- Discussions Policies
CREATE POLICY "Discussions are viewable by appropriate department or all." ON public.discussions FOR SELECT USING (
  (type = 'college' OR department = (SELECT department FROM public.profiles WHERE id = auth.uid()))
  AND NOT EXISTS (
    SELECT 1 FROM public.blocks 
    WHERE (blocker_id = author_id AND blocked_id = auth.uid()) 
    OR (blocker_id = auth.uid() AND blocked_id = author_id)
  )
);
CREATE POLICY "Users can insert discussions in their department or college." ON public.discussions FOR INSERT WITH CHECK (
  auth.uid() = author_id AND
  (type = 'college' OR department = (SELECT department FROM public.profiles WHERE id = auth.uid())) AND
  NOT (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
);

-- Comments Policies
CREATE POLICY "Comments viewable by everyone." ON public.comments FOR SELECT USING (true);
CREATE POLICY "Users can insert their own comments." ON public.comments FOR INSERT WITH CHECK (
  auth.uid() = author_id AND
  NOT (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
);

-- Trigger for profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, profile_image)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
