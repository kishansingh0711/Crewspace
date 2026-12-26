-- Turns on Row Level Security for every table, with no policies.
-- Supabase's public (anon) key can then read and change nothing. The app itself connects as the
-- table owner through Prisma, which is not affected.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
