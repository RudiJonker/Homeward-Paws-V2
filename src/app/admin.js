import {useEffect,useState} from 'react';
import {Stack} from 'expo-router';
import {ActivityIndicator,StyleSheet,Text,View} from 'react-native';
import {Card,Screen,styles as s} from '../ui';
import {useAuth} from '../auth';
import {supabase} from '../supabase';
import {spacing} from '../theme';
import {useAdminAccess} from '../use-admin-access';
import CreateSponsorForm from '../components/CreateSponsorForm';
import ModerationQueue from '../components/ModerationQueue';

const statistics=[
  ['signed_up','Signed-up users'],
  ['missing','Missing pets'],
  ['found','Found pets'],
  ['sighted','Sighted pets'],
  ['reunited','Reunited pets'],
];

function AdminStatistics(){
  const [totals,setTotals]=useState(null);
  const [failed,setFailed]=useState(false);

  useEffect(()=>{
    const controller=new AbortController();
    supabase.rpc('get_admin_statistics').abortSignal(controller.signal).then(({data,error})=>{
      if(controller.signal.aborted)return;
      if(error||!data)setFailed(true);
      else setTotals(data);
    });
    return ()=>controller.abort();
  },[]);

  if(failed)return <Text style={s.body}>Could not load statistics. Reopen Admin to try again.</Text>;
  if(!totals)return <ActivityIndicator accessibilityLabel="Loading statistics"/>;

  return <View style={local.grid}>
    {statistics.map(([key,label])=><Card key={key} style={local.stat}>
      <Text style={s.h1}>{totals[key].toLocaleString('en-ZA')}</Text>
      <Text style={s.body}>{label}</Text>
    </Card>)}
  </View>;
}

export default function Admin(){
  const {session}=useAuth();
  const access=useAdminAccess();
  return <Screen>
    <Stack.Screen options={{title:'Admin'}}/>
    {access==='loading'?<ActivityIndicator accessibilityLabel="Checking admin access"/>:null}
    {access==='allowed'?<View key={session.user.id} style={local.adminContent}>
      <AdminStatistics/>
      <ModerationQueue/>
      <CreateSponsorForm/>
    </View>:null}
    {access==='denied'?<Text style={s.body}>Admin access is required.</Text>:null}
    {access==='error'?<Text style={s.body}>Could not check admin access. Please reopen this screen to try again.</Text>:null}
  </Screen>;
}

const local=StyleSheet.create({
  adminContent:{gap:spacing.md},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  stat:{flexBasis:'46%',flexGrow:1,gap:4},
});
