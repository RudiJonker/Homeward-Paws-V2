import {Alert,Share,Text} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {Screen,Card,Button,Status,styles as s} from '../../ui';
import {useStore} from '../../store';
import {RemoveReportButton} from '../../components/RemoveReportButton';
import ModerationMenu from '../../components/ModerationMenu';
import {useAuth} from '../../auth';

export default function Manage(){
  const {id,fromMyReports}=useLocalSearchParams(),{alerts,endAlert}=useStore(),{session}=useAuth();
  const alert=alerts.find(item=>item.id===id);
  if(!alert)return <Screen title="Alert unavailable"/>;
  if(alert.ownerId!==session?.user.id)return <Screen title="Private owner view" lead="Only the member who posted this alert can manage it."><Button title="View public alert" onPress={()=>router.replace(`/alert/${alert.id}`)}/></Screen>;
  function finish(status){
    Alert.alert(status==='reunited'?'Mark reunited?':'Close without reunion?',status==='reunited'?'This removes the alert from Browse and moves it to past cases.':'This closes the alert without saying the pet was reunited.',[
      {text:'Cancel',style:'cancel'},
      {text:'Confirm',onPress:async()=>{try{await endAlert(alert.id,status);router.replace('/profile')}catch(error){Alert.alert('Alert could not be updated',error.message)}}},
    ]);
  }
  return <Screen title={`Manage ${alert.name}`} lead={alert.id}>
    <Status value={alert.status}/>
    <Button title="View public alert" kind="secondary" onPress={()=>router.push(`/alert/${alert.id}`)}/>
    <Button title="Share again" kind="secondary" icon="share-variant" onPress={()=>Share.share({message:`${alert.status==='missing'?`${alert.name} is missing.`:`${alert.name}'s alert has been resolved.`} Homeward Paws reference: ${alert.id}.`})}/>
    <Text style={s.h2}>Private community responses</Text>
    {alert.sightings.map(sighting=><Card key={sighting.id}>
      <ModerationMenu sourceType="private_sighting" sourceId={sighting.id} userId={sighting.authorId}/>
      <Text style={s.muted}>{sighting.responseType==='found'?'FOUND SAFELY':'SIGHTED'}</Text><Text style={s.h2}>{sighting.area}</Text><Text style={s.body}>{sighting.when}</Text>{sighting.note?<Text style={s.body}>{sighting.note}</Text>:null}{sighting.whatsappRequested?<>{sighting.contactStatus==='declined'?<Text style={s.muted}>WhatsApp contact request declined</Text>:<Button title={sighting.contactStatus==='accepted'?'Contact & safety':'Review contact request'} kind="secondary" icon="whatsapp" onPress={()=>router.push(`/contact/${sighting.id}`)}/>}</>:sighting.responseType==='found'?<Text style={s.muted}>No contact consent was included with this earlier Found update. The finder must submit a new update with contact enabled.</Text>:null}</Card>)}
    {!alert.sightings.length?<Card><Text style={s.body}>No sightings or found updates yet.</Text></Card>:null}
    {alert.status==='missing'?<Card><Text style={s.h2}>End this alert</Text><Button title="Mark reunited" icon="home-heart" onPress={()=>finish('reunited')}/><Button title="Close without reunion" kind="danger" onPress={()=>finish('closed')}/></Card>:null}
    {fromMyReports==='1'&&['closed','reunited'].includes(alert.status)?<RemoveReportButton kind="missing" reportId={alert.databaseId}/>:null}
  </Screen>;
}
