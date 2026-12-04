import {useRef,useState} from 'react';
import {Alert} from 'react-native';
import {router} from 'expo-router';
import {supabase} from '../supabase';
import {Button} from '../ui';

export function RemoveReportButton({kind,reportId}){
  const saving=useRef(false);
  const [busy,setBusy]=useState(false);

  async function remove(){
    if(saving.current)return;
    saving.current=true;
    setBusy(true);
    try {
      const {error}=await supabase.rpc('hide_finished_report',{report_kind:kind,report_id:reportId});
      if(error)throw error;
      router.back();
    } catch {
      Alert.alert('Could not remove report','Please try again.');
    } finally {
      saving.current=false;
      setBusy(false);
    }
  }

  return <Button title={busy?'Removing…':'Remove from My reports'} disabled={busy} kind="secondary" onPress={()=>
    Alert.alert('Remove from My reports?','This hides the report from your list. Any reunion posted in Browse stays visible for its usual period.',[
      {text:'Cancel',style:'cancel'},
      {text:'Remove',onPress:remove},
    ])
  }/>;
}
