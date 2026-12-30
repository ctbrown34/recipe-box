-- Optional Todoist grocery list. Fill in your own values, then run once after schema.sql.
insert into public.recipe_settings (key, value) values
  ('grocery_project_id', 'YOUR-TODOIST-PROJECT-ID'),
  ('grocery_emails', 'you@example.com'),        -- comma-separated, lowercase
  ('anon_key', 'YOUR-SUPABASE-ANON-JWT'),
  ('sort_key', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

-- Every 2 minutes, sort items that have no department section yet.
-- To stop: select cron.unschedule('recipe-grocery-sort');
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('recipe-grocery-sort', '*/2 * * * *', $job$
  select net.http_post(
    url := 'https://YOUR-PROJECT.supabase.co/functions/v1/recipe-grocery',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select value from public.recipe_settings where key = 'anon_key'),
      'x-sort-key', (select value from public.recipe_settings where key = 'sort_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$job$);
