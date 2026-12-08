import {useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,Text} from 'react-native';
import * as Linking from 'expo-linking';
import {Stack} from 'expo-router';
import {Button,Card,Screen,styles as s} from '../ui';
import {supabase} from '../supabase';
import {colors} from '../theme';

const sponsorshipUrl='https://homewardpaws.org.za/sponsor.html';

async function openWebsite(url){
  try{
    await Linking.openURL(url);
  }catch{
    Alert.alert('Could not open website','Please try again.');
  }
}

export default function Sponsors(){
  const [sponsors,setSponsors]=useState(null);
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);

  useEffect(()=>{
    const controller=new AbortController();
    supabase.from('sponsors').select('id,name,business,website')
      .order('name').order('id').abortSignal(controller.signal)
      .then(({data,error})=>{
        if(controller.signal.aborted)return;
        if(error)setFailed(true);
        else setSponsors(data);
      });
    return ()=>controller.abort();
  },[attempt]);

  function retry(){
    setFailed(false);
    setAttempt(value=>value+1);
  }

  return <Screen bannerPlacement="sponsors">
    <Stack.Screen options={{title:'Our Sponsors'}}/>
    {failed?<>
      <Text style={s.body}>Could not load sponsors.</Text>
      <Button title="Try again" kind="secondary" onPress={retry}/>
    </>:sponsors===null?<ActivityIndicator accessibilityLabel="Loading sponsors"/>:null}
    {sponsors?.length===0?<Text style={s.body}>No sponsors to show yet.</Text>:null}
    {sponsors?.map(({id,name,business,website})=><Card key={id}>
      <Text style={s.h2}>{name}</Text>
      {business?<Text style={s.body}>{business}</Text>:null}
      {business&&website?<Pressable accessibilityRole="link" onPress={()=>openWebsite(website)}>
        <Text style={[s.body,{color:colors.primary,textDecorationLine:'underline'}]}>{website}</Text>
      </Pressable>:null}
    </Card>)}
    <Button title="Become a sponsor" kind="secondary" onPress={()=>openWebsite(sponsorshipUrl)}/>
  </Screen>;
}
