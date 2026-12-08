import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Text} from 'react-native';
import * as Linking from 'expo-linking';
import {router,Stack,useLocalSearchParams} from 'expo-router';
import {Button,Card,Screen,styles as s} from '../../ui';
import {useAuth} from '../../auth';
import {useStore} from '../../store';
import {supabase} from '../../supabase';
import {whatsappNumber} from '../../mobile';
import {colors} from '../../theme';
import ModerationMenu from '../../components/ModerationMenu';

export default function ContactSafety(){
  const params=useLocalSearchParams(),id=Array.isArray(params.id)?params.id[0]:params.id,contactKind=params.kind==='found'?'found':params.kind==='sighted'?'sighted':'missing';
  const {profile}=useAuth(),{alerts,loadAlerts,loadFoundReports,loadSightedReports,foundReports,sightedReports}=useStore();
  const [request,setRequest]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[understood,setUnderstood]=useState(false),[message,setMessage]=useState('');

  const load=useCallback(async()=>{
    const rpc=contactKind==='found'?'get_found_contact_request':contactKind==='sighted'?'get_sighted_contact_request':'get_sighting_contact_request';
    const {data,error}=await supabase.rpc(rpc,contactKind==='missing'?{p_sighting_id:id}:{p_request_id:id}).maybeSingle();
    if(error)setMessage(error.message);
    else setRequest(data);
    setLoading(false);
    return data;
  },[id,contactKind]);
  useEffect(()=>{load()},[load]);

  async function respond(response){
    setBusy(true);setMessage('');
    const rpc=contactKind==='found'?'respond_to_found_contact':contactKind==='sighted'?'respond_to_sighted_contact':'respond_to_sighting_contact';
    const {error}=await supabase.rpc(rpc,contactKind==='missing'?{p_sighting_id:id,p_response:response}:{p_request_id:id,p_response:response});
    if(error){setBusy(false);return setMessage(error.message)}
    if(contactKind==='found')await loadFoundReports();else if(contactKind==='sighted')await loadSightedReports();else await loadAlerts();
    if(response==='declined'){setBusy(false);return router.back()}
    await load();
    setBusy(false);
  }

  function decline(){
    const requestLabel=request?.response_type==='found_claim'||request?.response_type==='sighted_claim'?'possible ownership claim':request?.response_type==='found'?'found update':'sighting';
    Alert.alert('Decline contact request?',`The ${requestLabel} remains available, but WhatsApp contact will not be opened.`,[
      {text:'Cancel',style:'cancel'},
      {text:'Decline',style:'destructive',onPress:()=>respond('declined')},
    ]);
  }

  async function openWhatsApp(){
    const number=whatsappNumber(request?.mobile);
    if(!number)return setMessage('The requester does not have a valid South African mobile number.');
    const reference=request.alert_reference||request.report_reference;
    const recipient=request.requester_name?.trim()||'there';
    const sender=profile?.display_name?.trim()||'a Homeward Paws member';
    const petName=request.animal_name?.trim()||'my pet';
    const topics={
      found:`your found update for ${petName}`,
      found_claim:'your contact request about the pet I found',
      sighted_claim:'your contact request about the pet I sighted',
    };
    const topic=topics[request.response_type]||`your sighting of ${petName}`;
    const reportReference=reference?`, report reference ${reference}`:'';
    const text=`Hi ${recipient}, this is ${sender}. I am contacting you about ${topic}${reportReference}, on the Homeward Paws App.`;
    setBusy(true);setMessage('');
    try{await Linking.openURL(`https://wa.me/${number}?text=${encodeURIComponent(text)}`)}
    catch(error){setMessage(`WhatsApp could not be opened: ${error.message}`)}
    finally{setBusy(false)}
  }

  async function inviteOwner(){
    setBusy(true);setMessage('');
    try{
      const {error}=await supabase.rpc('invite_found_reunion',{p_request_id:id});
      if(error)throw error;
      await loadFoundReports();
      Alert.alert('Owner can now confirm','Ask the owner to open this Found report in Homeward Paws and confirm once their pet is back with them.');
    }catch(error){setMessage(error.message)}finally{setBusy(false)}
  }

  if(loading)return <Screen title="Contact & safety"><ActivityIndicator color={colors.primary}/></Screen>;
  if(!request)return <Screen title="Contact unavailable" lead="This private request is unavailable or does not belong to your report.">{message?<Text style={[s.body,{color:colors.error}]}>{message}</Text>:null}<Button title="Go back" onPress={()=>router.back()}/></Screen>;

  const foundReport=contactKind==='found'?foundReports.find(report=>report.id===request.report_reference):null;
  const sightedReport=contactKind==='sighted'?sightedReports.find(report=>report.id===request.report_reference):null;
  const missingAlert=contactKind==='missing'?alerts.find(alert=>alert.id===request.alert_reference):null;
  const requesterId=missingAlert?.sightings.find(item=>item.id===id)?.authorId
    || (foundReport||sightedReport)?.contacts.find(item=>item.id===id)?.requester_id;
  const sourceType=contactKind==='missing'?'private_sighting':`${contactKind}_contact`;
  const invited=foundReport?.contacts.some(contact=>contact.id===id&&contact.reunion_invited);
  return <Screen title="Contact & safety" lead={`${request.animal_name} - ${request.alert_reference||request.report_reference}`}>
    <Stack.Screen options={{headerRight: () => <ModerationMenu sourceType={sourceType}
      sourceId={id} userId={requesterId} userName={request.requester_name}/>}}/>
    <Card><Text style={s.h2}>Contact request from {request.requester_name}</Text>{request.requester_area?<Text style={s.body}>{request.requester_area}</Text>:null}<Text style={s.body}>{contactKind==='found'?'This member thinks the found pet may belong to them and asked you to contact them on WhatsApp.':contactKind==='sighted'?'This member thinks the sighted pet may belong to them and asked you to contact them on WhatsApp.':`This member sent you a private ${request.response_type==='found'?'found update':'sighting'} and asked you to continue the conversation on WhatsApp.`}</Text></Card>
    <Card><Text style={s.h2}>Before continuing</Text><Text style={s.body}>A found or sighted report does not prove that this is the same pet. Both parties should confirm identity using photos, a microchip or a distinctive marking that was not shared publicly.</Text><Text style={s.body}>Be cautious of anyone demanding money or pressuring you to pay a reward. Do not send money before the pet and the other party have been properly verified.</Text><Text style={s.body}>WhatsApp will show your phone number to the other person once you send the message. Avoid sharing sensitive information, meet in a public place where possible, and let someone you trust know where you are going.</Text><Text style={s.body}>Share an exact location only when you feel it is safe to do so.</Text></Card>
    {request.contact_status==='pending'?<><Button title={busy?'Accepting...':'Accept contact request'} icon="check" disabled={busy} onPress={()=>respond('accepted')}/><Button title="Decline request" kind="danger" disabled={busy} onPress={decline}/></>:null}
    {foundReport?.status==='found'&&request.contact_status==='accepted'?<Card>
      <Text style={s.h2}>Reunion confirmation</Text>
      {invited?<Text style={s.body}>Waiting for {request.requester_name} to confirm the reunion.</Text>:<>
        <Text style={s.body}>Invite this person only after you’ve verified they own the pet and arranged the handover.</Text>
        <Button title="Invite owner to confirm reunion" kind="secondary" disabled={busy} onPress={()=>Alert.alert('Invite this owner?',`Only ${request.requester_name} will be able to confirm this reunion.`,[
          {text:'Cancel',style:'cancel'},{text:'Send invitation',onPress:inviteOwner},
        ])}/>
      </>}
    </Card>:null}
    {request.contact_status==='accepted'?<><Button title={understood?'Safety notice understood':'I understand the safety notice'} kind="secondary" icon={understood?'check-circle':'shield-check-outline'} disabled={busy} onPress={()=>setUnderstood(value=>!value)}/><Button title={busy?'Opening WhatsApp...':'Continue on WhatsApp'} icon="whatsapp" disabled={busy||!understood} onPress={openWhatsApp}/></>:null}
    {message?<Text style={[s.body,{color:colors.error}]}>{message}</Text>:null}
  </Screen>;
}
