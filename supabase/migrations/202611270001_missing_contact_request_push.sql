create extension if not exists pg_net with schema extensions;

create function public.send_missing_contact_request_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient_id uuid;
  messages jsonb;
begin
  select owner_id into recipient_id
  from public.missing_alerts
  where reference = new.alert_reference
    and status = 'missing'
    and whatsapp_enabled
    and owner_id <> new.author_id;

  if recipient_id is null then
    return new;
  end if;

  select jsonb_agg(jsonb_build_object(
    'to', expo_push_token,
    'title', 'New contact request',
    'body', 'Open Homeward Paws to review the request.',
    'sound', 'default',
    'priority', 'high',
    'ttl', 3600,
    'channelId', 'community-updates',
    'data', jsonb_build_object(
      'type', 'missing-contact-request',
      'requestId', new.id,
      'recipientId', recipient_id
    )
  )) into messages
  from (
    select expo_push_token
    from public.push_notification_tokens
    where user_id = recipient_id and platform = 'android'
    order by updated_at desc, id
    limit 100
  ) as devices;

  if messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := messages
    );
  end if;
  return new;
exception when others then
  raise warning 'Could not queue Missing contact request push (%).', sqlstate;
  return new;
end;
$$;

revoke all on function public.send_missing_contact_request_push() from public, anon, authenticated;

create trigger missing_contact_request_push
after insert on public.alert_sightings
for each row
when (new.whatsapp_requested and new.contact_status = 'pending')
execute function public.send_missing_contact_request_push();
