import {useCallback,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {AlertCard,Button,Card,Screen,Status,styles as s} from '../ui';
import {useAuth} from '../auth';
import {useStore} from '../store';
import {colors} from '../theme';
import {supabase} from '../supabase';

function ReportTab({label,selected,onPress,badge=0}){return <Pressable accessibilityRole="tab" accessibilityState={{selected}} onPress={onPress} style={[local.tab,selected&&local.selected]}><Text style={[local.label,selected&&local.selectedLabel]}>{label}</Text>{badge?<View style={local.badge}><Text style={local.badgeText}>{badge>99?'99+':badge}</Text></View>:null}</Pressable>}

export default function MyReports(){
  const {session}=useAuth(),{alerts,foundReports,sightedReports,refreshReports}=useStore();
  const [view,setView]=useState('own');
  const [hidden,setHidden]=useState(null);
  const userId=session?.user.id;
  const loadHidden=useCallback(async()=>{
    const {data,error}=await supabase.from('hidden_my_reports')
      .select('missing_id,found_id,sighted_id').eq('user_id',userId);
    if(error)throw error;
    return new Set(data.map(row=>row.missing_id??row.found_id??row.sighted_id));
  },[userId]);
  useFocusEffect(useCallback(()=>{
    if(!userId)return;
    let active=true;
    loadHidden().then(ids=>{
      if(active)setHidden({userId,ids});
    }).catch(()=>{
      if(active)setHidden(previous=>({userId,ids:previous?.userId===userId?previous.ids:null,error:true}));
    });
    return ()=>{active=false};
  },[userId,loadHidden]));

  const hiddenIds=hidden?.userId===userId?hidden?.ids:null;
  function openReport(route,id){
    router.push({pathname:`/${route}/${id}`,params:{fromMyReports:'1'}});
  }
  async function refresh(){
    if(!userId)return refreshReports();
    try {
      const [ids]=await Promise.all([loadHidden(),refreshReports()]);
      setHidden({userId,ids});
    } catch(error) {
      setHidden(previous=>({userId,ids:previous?.userId===userId?previous.ids:null,error:true}));
      throw error;
    }
  }
  const reunionInvites=userId?foundReports.filter(report=>report.status==='found'&&report.contacts.some(
    request=>request.requester_id===userId&&request.reunion_invited
  )):[];
  const sent=userId?alerts.flatMap(alert=>alert.sightings
    .filter(response=>response.authorId===userId)
    .map(response=>({alert,response})))
    .sort((a,b)=>Date.parse(b.response.createdAt)-Date.parse(a.response.createdAt)):[];
  const reports=alerts.filter(alert=>alert.ownerId===userId&&!hiddenIds?.has(alert.databaseId));
  const found=foundReports.filter(report=>report.ownerId===userId&&!hiddenIds?.has(report.databaseId));
  const sighted=sightedReports.filter(report=>report.ownerId===userId&&!hiddenIds?.has(report.databaseId));
  const missingPending=reports.reduce((total,report)=>total+report.sightings.filter(item=>item.contactStatus==='pending').length,0);
  const otherPending=[...found,...sighted].reduce((total,report)=>total+report.contacts.filter(item=>item.contact_status==='pending').length,0);
  return <Screen title="My reports" lead="Manage your reports and see private responses you sent." onRefresh={refresh}>
    {hidden?.userId===userId&&hidden?.error?<Text style={s.body}>Could not load which reports you removed. Pull down to try again.</Text>:null}
    <View accessibilityRole="tablist" style={local.tabs}><ReportTab label="My own pets" badge={missingPending} selected={view==='own'} onPress={()=>setView('own')}/><ReportTab label="Other pet reports" badge={otherPending} selected={view==='other'} onPress={()=>setView('other')}/></View>
    {view==='own'?<>{reports.map(alert=>{const count=alert.sightings.filter(item=>item.contactStatus==='pending').length;return <AlertCard key={alert.id} alert={alert} noticeCount={count} onPress={()=>openReport('manage',alert.id)}/>})}{!reports.length?<Text style={s.body}>No reports to show for your pets.</Text>:null}</>:<>
      <Text style={s.h2}>Published reports</Text>
      {found.map(report=>{const count=report.contacts.filter(item=>item.contact_status==='pending').length;return <AlertCard key={`found-${report.id}`} alert={report} noticeCount={count} onPress={()=>openReport('manage-found',report.id)}/>})}{sighted.map(report=>{const count=report.contacts.filter(item=>item.contact_status==='pending').length;return <AlertCard key={`sighted-${report.id}`} alert={report} noticeCount={count} onPress={()=>openReport('manage-sighted',report.id)}/>})}{!found.length&&!sighted.length?<Text style={s.body}>No published Found or Sighted reports to show.</Text>:null}
      <Text style={s.h2}>Responses I sent</Text>
      {reunionInvites.map(report=><Card key={`reunion-${report.id}`}>
        <Text style={s.h2}>Reunion confirmation requested</Text>
        <Text style={s.body}>{report.type} · {report.id}</Text>
        <Button title="View Found report" kind="secondary" onPress={()=>router.push(`/found/${report.id}`)}/>
      </Card>)}
      {sent.map(({alert,response})=><Card key={response.id}>
        <View style={s.row}><Status value={alert.status}/><Text style={s.ref}>{alert.id}</Text></View>
        <Text style={s.h2}>{alert.name}</Text>
        <Text style={s.body}>{response.responseType==='found'?'Found update sent privately':'Sighting sent privately'}</Text>
        <Text style={s.muted}>{new Date(response.createdAt).toLocaleString('en-ZA',{dateStyle:'medium',timeStyle:'short'})}</Text>
        <Button title="View report" kind="secondary" onPress={()=>router.push(`/alert/${alert.id}`)}/>
      </Card>)}
      {!sent.length&&!reunionInvites.length?<Text style={s.body}>No private responses sent yet.</Text>:null}
    </>}
  </Screen>;
}

const local=StyleSheet.create({
  tabs:{flexDirection:'row',borderBottomWidth:1,borderBottomColor:colors.border},
  tab:{flex:1,minHeight:54,flexDirection:'row',gap:6,alignItems:'center',justifyContent:'center',paddingHorizontal:8,borderBottomWidth:3,borderBottomColor:'transparent'},
  selected:{borderBottomColor:colors.primary},
  label:{fontFamily:'Nunito_700Bold',fontSize:14,textAlign:'center',color:colors.muted},
  selectedLabel:{color:colors.primary},
  badge:{minWidth:21,height:21,paddingHorizontal:5,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:colors.error},
  badgeText:{fontFamily:'Nunito_800ExtraBold',fontSize:10,color:'white'},
});
