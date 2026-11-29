import {Image,Text} from 'react-native';
import {router} from 'expo-router';
import {Screen,Card,Button,AlertCard,styles as s} from '../../ui';
import {useStore} from '../../store';
import {useAuth} from '../../auth';

export default function Home(){
  const {alerts,pendingContactCount,refreshReports}=useStore();
  const {session}=useAuth();
  const activeAlerts=session?alerts.filter(alert=>alert.ownerId===session.user.id&&alert.status==='missing'):[];
  return <Screen title="Bring them home" lead="Quick help when a pet goes missing." onRefresh={refreshReports}>
    <Image source={require('../../../assets/logo-horizontal.png')} style={{width:220,height:82,resizeMode:'contain',alignSelf:'center'}}/>
    <Card>
      <Button title="Report my pet missing" icon="alert-circle" onPress={()=>router.push('/report-missing')}/>
      <Button title="Browse missing pets" icon="magnify" kind="secondary" onPress={()=>router.push('/browse')}/>
    </Card>
    {pendingContactCount?<Card><Text style={s.h2}>Contact requests waiting: {pendingContactCount}</Text><Text style={s.body}>Someone is waiting for you to review a private contact request about one of your reports.</Text><Button title="Review contact requests" icon="message-alert" onPress={()=>router.push('/my-reports')}/></Card>:null}
    {activeAlerts.length>0&&<>
      <Text style={s.h2}>{activeAlerts.length===1?'My active alert':'My active alerts'}</Text>
      {activeAlerts.map(alert=><AlertCard
        key={alert.id}
        alert={alert}
        compact
        responseCount={alert.sightings.length}
        noticeCount={alert.sightings.filter(item=>item.contactStatus==='pending').length}
        onPress={()=>router.push(`/manage/${alert.id}`)}
      />)}
    </>}
  </Screen>;
}
