-- =====================================================================
-- Agenda a Edge Function "notify-unlocks" para rodar a cada minuto.
-- Antes: faça deploy da função e defina os secrets (veja o README).
-- Troque <PROJECT_REF> e <CRON_SECRET>.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'notify-unlocks',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/notify-unlocks',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', '<CRON_SECRET>'
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Para remover:
-- select cron.unschedule('notify-unlocks');
