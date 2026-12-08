import {useState} from 'react';
import {Alert, Text} from 'react-native';
import {supabase} from '../supabase';
import {useStore} from '../store';
import {Button, Card, styles as s} from '../ui';

export default function BlockedMembers() {
  const {refreshReports} = useStore();
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (rows) {
      setRows(null);
      return;
    }
    setBusy(true);
    const {data, error} = await supabase.from('member_blocks')
      .select('blocked_id, blocked_name').order('blocked_name');
    setBusy(false);
    if (error) Alert.alert('Could not load blocked users', 'Please try again.');
    else setRows(data);
  }

  async function unblock(id) {
    setBusy(true);
    try {
      const {error} = await supabase.from('member_blocks').delete().eq('blocked_id', id);
      if (error) throw error;
      setRows(previous => previous.filter(row => row.blocked_id !== id));
      await refreshReports();
    } catch {
      Alert.alert('Could not update blocked users', 'Please refresh and try again.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Button title={rows ? 'Hide blocked users' : 'Blocked users'} kind="secondary" disabled={busy} onPress={toggle}/>
    {rows?.length === 0 && <Text style={s.muted}>No blocked users.</Text>}
    {rows?.map(row => <Card key={row.blocked_id}>
      <Text style={s.body}>{row.blocked_name}</Text>
      <Button title="Unblock" kind="secondary" disabled={busy} onPress={() => unblock(row.blocked_id)}/>
    </Card>)}
  </>;
}
