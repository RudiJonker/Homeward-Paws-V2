import {Image,Pressable,Text,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {router} from 'expo-router';
import {Screen,Button,Status,styles as s} from '../../ui';
import {useStore} from '../../store';
import {useAuth} from '../../auth';
import {colors} from '../../theme';
import BlockedMembers from '../../components/BlockedMembers';

export default function Profile(){
  const {animals,alerts}=useStore();
  const {session,profile}=useAuth();
  if(!session)return <Screen title="Profile" lead="Sign in to manage your private profile and pets."><Button title="Log in" onPress={()=>router.push('/login')}/><Button title="Create account" kind="secondary" onPress={()=>router.push('/signup')}/></Screen>;
  return <Screen title={profile?.display_name||'Profile'}>
      <Text style={s.h2}>My Pets</Text>
      {animals.map(animal=>{const status=alerts.some(item=>item.animalId===animal.id&&item.ownerId===session.user.id&&item.status==='missing')?'missing':'safe';return <Pressable key={animal.id} style={[s.card,s.listCard]} onPress={()=>router.push(`/animal/${animal.id}`)}><Image source={animal.photo} style={s.thumbnail}/><View style={s.listBody}><Text style={s.h2}>{animal.name}</Text><Text style={s.body} numberOfLines={2}>{animal.type} · {animal.area}</Text><Status value={status}/></View><MaterialCommunityIcons name="chevron-right" size={28} color={colors.muted}/></Pressable>})}
      {!animals.length?<Text style={s.body}>No pets saved yet.</Text>:null}
      <Text style={s.h2}>Settings</Text>
      <BlockedMembers key={session.user.id}/>
  </Screen>;
}
