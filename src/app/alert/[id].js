import {Image,Share,Text} from 'react-native';
import {router,Stack,useLocalSearchParams} from 'expo-router';
import {Screen,Card,Button,Status,styles as s} from '../../ui';
import {useStore} from '../../store';
import {useAuth} from '../../auth';
import ModerationMenu from '../../components/ModerationMenu';

export default function PublicAlert(){
  const {id}=useLocalSearchParams(),{alerts,following,toggleFollow}=useStore(),{session,setPendingAction}=useAuth();
  const alert=alerts.find(item=>item.id===id);
  if(!alert)return <Screen title="Alert unavailable"/>;
  const owns=alert.ownerId&&alert.ownerId===session?.user.id,isMissing=alert.status==='missing',isFollowing=following.includes(alert.id);
  const title=isMissing?`${alert.name} is missing`:alert.status==='reunited'?`${alert.name} is safe`:`${alert.name} alert closed`;
  async function share(){
    const summary=isMissing?`${alert.name} is missing near ${alert.area}.`:`${alert.name}'s alert has been resolved.`;
    await Share.share({message:`${summary} Homeward Paws reference: ${alert.id}.`});
  }
  async function follow(){
    if(!session){await setPendingAction({route:`/alert/${alert.id}`,action:'follow'});router.push('/login');return}
    await toggleFollow(alert.id);
  }
  return <Screen title={title} bannerPlacement="reportDetails" lead={`Public alert · ${alert.id}`}>
    <Image source={alert.photo} style={s.photo}/>
    <Status value={alert.status}/>
    <Stack.Screen options={{headerRight: () => <ModerationMenu sourceType="missing"
      sourceId={alert.databaseId} userId={alert.ownerId} userName={alert.ownerName}/>}}/>
    <Text style={s.muted}>Posted by {alert.ownerName}</Text>
    <Card><Text style={s.h2}>Last seen</Text><Text style={s.body}>{alert.area}</Text><Text style={s.body}>{alert.lastSeen}</Text><Text style={s.body}>{alert.description}</Text>{alert.extra?<Text style={s.body}>{alert.extra}</Text>:null}</Card>
    <Button title="Share alert" icon="share-variant" onPress={share}/>
    {owns?<Button title="Manage alert" kind="secondary" onPress={()=>router.push(`/manage/${alert.id}`)}/>:isMissing?<>
      <Button title={isFollowing?'Unfollow alert':'Follow alert'} kind="secondary" onPress={follow}/>
      {session?<><Button title="I found this pet" icon="home-heart" onPress={()=>router.push({pathname:`/sighting/${alert.id}`,params:{responseType:'found'}})}/><Button title="I saw this pet" kind="secondary" icon="eye" onPress={()=>router.push(`/sighting/${alert.id}`)}/></>:<><Button title="Log in - I found this pet" icon="home-heart" onPress={async()=>{await setPendingAction({route:`/sighting/${alert.id}`,draft:{responseType:'found'}});router.push('/login')}}/><Button title="Log in - I saw this pet" kind="secondary" icon="eye" onPress={async()=>{await setPendingAction({route:`/sighting/${alert.id}`,draft:{responseType:'sighted'}});router.push('/login')}}/></>}
    </>:isFollowing?<Button title="Unfollow alert" kind="secondary" onPress={follow}/>:null}
  </Screen>;
}
