import {useState} from 'react';
import {Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {useAuth} from '../auth';
import {useStore} from '../store';
import {supabase} from '../supabase';
import {colors, spacing} from '../theme';
import {Button, Field, styles as s} from '../ui';

const reasons = [
  ['inappropriate_content', 'Inappropriate photo or text'],
  ['scam_or_spam', 'Scam or spam'],
  ['misleading_content', 'False or misleading information'],
  ['harassment', 'Harassment'],
  ['privacy_violation', 'Private information'],
  ['other', 'Other'],
];

export default function ModerationMenu({sourceType, sourceId, userId, userName}) {
  const {session, profile} = useAuth();
  const {refreshReports} = useStore();
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (!session || !profile?.profile_completed || !sourceId || !userId || userId === session.user.id) return null;

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const {error} = mode === 'block'
        ? await supabase.from('member_blocks').insert({
          blocked_id: userId, blocked_name: (userName || 'Homeward Paws member').slice(0, 120),
        })
        : await supabase.rpc('submit_moderation_report', {
          p_report_type: mode, p_source_type: sourceType, p_source_id: sourceId,
          p_reason: reason, p_comment: comment,
        });
      if (error && !(mode === 'block' && error.code === '23505')) throw error;
      setMode(null);
      if (mode === 'block') {
        await refreshReports();
        Alert.alert('User blocked');
      } else {
        Alert.alert('Report sent', 'An admin will review your report.');
      }
    } catch {
      Alert.alert('Could not complete the action', 'Please refresh and try again.');
    } finally {
      setBusy(false);
    }
  }

  function open() {
    setReason('');
    setComment('');
    setMode('menu');
  }

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Reporting and blocking options"
      onPress={open} style={{padding: 10}}>
      <MaterialCommunityIcons name="dots-horizontal" size={24} color={colors.muted}/>
    </Pressable>
    <Modal visible={Boolean(mode)} transparent animationType="fade"
      onRequestClose={() => { if (!busy) setMode(null); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: '#0005'}}>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          style={{flexGrow: 0, flexShrink: 1}} contentContainerStyle={s.card}>
          {mode === 'menu' ? <>
            <Button kind="secondary" title="Report this post" onPress={() => setMode('content')}/>
            <Button kind="secondary" title="Report this user" onPress={() => setMode('user')}/>
            <Button kind="secondary" title="Block this user" onPress={() => setMode('block')}/>
          </> : mode === 'block' ? <>
            <Text style={s.h2}>Block this user?</Text>
            <Text style={s.body}>Their public posts will be hidden and neither of you can send the other new contact requests. You can unblock them from Profile.</Text>
            <Button title="Block user" disabled={busy} onPress={submit}/>
          </> : <>
            <Text style={s.h2}>{mode === 'user' ? 'Report this user' : 'Report this post'}</Text>
            {reasons.map(([value, label]) => <Pressable key={value} accessibilityRole="radio"
              accessibilityState={{checked: reason === value}} onPress={() => setReason(value)}
              style={{flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44}}>
              <MaterialCommunityIcons name={reason === value ? 'radiobox-marked' : 'radiobox-blank'}
                size={22} color={colors.muted}/>
              <Text style={s.body}>{label}</Text>
            </Pressable>)}
            <Field label="Comment (optional)" value={comment} onChangeText={setComment} multiline maxLength={500}/>
            <Button title="Send report" disabled={busy || !reason} onPress={submit}/>
          </>}
          <Button kind="secondary" title="Cancel" disabled={busy} onPress={() => setMode(null)}/>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </>;
}
