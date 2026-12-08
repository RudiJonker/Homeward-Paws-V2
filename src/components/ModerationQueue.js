import {useCallback, useEffect, useState} from 'react';
import {Alert, Text} from 'react-native';
import {router} from 'expo-router';
import {useStore} from '../store';
import {supabase} from '../supabase';
import {Button, Card, styles as s} from '../ui';

const routes = {missing: 'alert', found: 'found', sighted: 'sighted'};

export default function ModerationQueue() {
  const {alerts, foundReports, sightedReports, refreshReports} = useStore();
  const [rows, setRows] = useState(null);
  const [active, setActive] = useState(null);
  const [activeError, setActiveError] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async signal => {
    let query = supabase.from('moderation_reports').select('*')
      .eq('status', 'pending').order('created_at').order('id').limit(30);
    let activeQuery = supabase.rpc('list_active_moderation_actions').order('reviewed_at', {ascending: false});
    if (signal) {
      query = query.abortSignal(signal);
      activeQuery = activeQuery.abortSignal(signal);
    }
    const [{data, error}, actions] = await Promise.all([query, activeQuery]);
    if (signal?.aborted) return;
    setError(Boolean(error));
    if (!error) setRows(data);
    setActiveError(Boolean(actions.error));
    if (!actions.error) setActive(actions.data);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function resolve(row, action, title, message) {
    Alert.alert(title, message, [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Confirm', onPress: async () => {
        setBusy(true);
        const {error} = action === 'reverse'
          ? await supabase.rpc('reverse_moderation_action', {p_report_id: row.id})
          : await supabase.rpc('resolve_moderation_report', {p_report_id: row.id, p_action: action});
        if (error) Alert.alert('Could not update moderation', 'Please refresh and try again.');
        else {
          if (action === 'reverse') setActive(previous => previous?.filter(item => item.id !== row.id));
          else setRows(previous => previous?.filter(item => item.id !== row.id));
          await Promise.allSettled([load(), refreshReports()]);
        }
        setBusy(false);
      }},
    ]);
  }

  return <>
    <Text style={s.h2}>Moderation queue</Text>
    <Button title="Refresh queue" kind="secondary" disabled={busy} onPress={() => load()}/>
    {error ? <Text style={s.body}>Could not load the queue.</Text>
      : !rows ? <Text style={s.muted}>Loading reports…</Text>
      : rows.length === 0 ? <Text style={s.muted}>No pending reports.</Text> : null}
    {rows?.map(row => {
      const reports = {missing: alerts, found: foundReports, sighted: sightedReports}[row.source_type];
      const post = reports?.find(item => item.databaseId === row.source_id);
      return <Card key={row.id}>
        <Text style={s.h2}>{row.report_type === 'user' ? 'User report' : 'Content report'}</Text>
        <Text style={s.body}>{row.reason.replaceAll('_', ' ')}</Text>
        {row.comment ? <Text style={s.body}>{row.comment}</Text> : null}
        {row.source_excerpt ? <Text style={s.body}>Reported text · {row.source_excerpt}</Text> : null}
        <Text style={s.muted}>{row.source_type.replaceAll('_', ' ')} · {new Date(row.created_at).toLocaleDateString()}</Text>
        <Text style={s.muted} selectable>User {row.reported_user_id}</Text>
        <Text style={s.muted} selectable>Source {row.source_id}</Text>
        {post ? <Button title="View post" kind="secondary" onPress={() => router.push(`/${routes[row.source_type]}/${post.id}`)}/> : null}
        {routes[row.source_type] ? <Button title="Hide post" kind="secondary" disabled={busy}
          onPress={() => resolve(row, 'hide', 'Hide this post?', 'It will no longer be visible in public listings or direct links.')}/> : null}
        <Button title="Restrict posting and contact" kind="secondary" disabled={busy}
          onPress={() => resolve(row, 'restrict', 'Restrict this account?', 'This user will be unable to publish new pet reports, sightings, or contact requests.')}/>
        <Button title="Dismiss" kind="secondary" disabled={busy}
          onPress={() => resolve(row, 'dismiss', 'Dismiss this report?', 'The report will leave the pending queue.')}/>
      </Card>;
    })}
    <Text style={s.h2}>Active moderation actions</Text>
    {activeError ? <Text style={s.body}>Could not load active actions.</Text>
      : !active ? <Text style={s.muted}>Loading actions…</Text>
      : active.length === 0 ? <Text style={s.muted}>No active moderation actions.</Text> : null}
    {active?.map(row => {
      const hidden = row.resolution === 'hide';
      const label = hidden ? 'Unhide post' : 'Lift restriction';
      return <Card key={row.id}>
        <Text style={s.h2}>{hidden ? 'Post hidden' : 'Posting and contact restricted'}</Text>
        <Text style={s.muted} selectable>{hidden ? `Post ${row.source_id}` : `User ${row.reported_user_id}`}</Text>
        <Text style={s.body}>{row.reason.replaceAll('_', ' ')}</Text>
        {row.comment ? <Text style={s.body}>{row.comment}</Text> : null}
        <Button title={label} kind="secondary" disabled={busy || activeError}
          onPress={() => resolve(row, 'reverse', `${label}?`, hidden
            ? 'The post will return to normal visibility if it still exists and is eligible to appear.'
            : 'The member can publish and send new contact requests again, subject to normal app rules.')}/>
      </Card>;
    })}
  </>;
}
