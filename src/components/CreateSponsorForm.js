import {useRef,useState} from 'react';
import {Text} from 'react-native';
import {Button,Card,Field,styles as s} from '../ui';
import {supabase} from '../supabase';
import {colors} from '../theme';

export default function CreateSponsorForm(){
  const [name,setName]=useState('');
  const [business,setBusiness]=useState('');
  const [website,setWebsite]=useState('');
  const [saving,setSaving]=useState(false);
  const [feedback,setFeedback]=useState(null);
  const savingRef=useRef(false);

  async function save(){
    if(savingRef.current)return;
    const sponsorName=name.trim();
    const businessName=business.trim()||null;
    const websiteInput=website.trim();
    let websiteUrl=null;

    if(!sponsorName){
      setFeedback({error:true,text:'Enter the sponsor’s name.'});
      return;
    }
    if(websiteInput){
      try{
        const input=/^[a-z][a-z\d+.-]*:\/\//i.test(websiteInput)?websiteInput:`https://${websiteInput}`;
        const url=new URL(input);
        if(!/^https?:\/\//i.test(input)||/\s/.test(input)||!url.hostname||url.username||url.password||url.href.length>2048){
          throw new Error('Invalid website');
        }
        websiteUrl=url.href;
      }catch{
        setFeedback({error:true,text:'Enter a valid website, for example https://example.co.za.'});
        return;
      }
    }

    savingRef.current=true;
    setSaving(true);
    setFeedback(null);
    try{
      const {error}=await supabase.from('sponsors').insert({
        name:sponsorName,business:businessName,website:websiteUrl,
      });
      if(error)throw error;
      setName('');
      setBusiness('');
      setWebsite('');
      setFeedback({error:false,text:'Sponsor saved.'});
    }catch{
      setFeedback({error:true,text:'Could not save the sponsor. Please try again.'});
    }finally{
      savingRef.current=false;
      setSaving(false);
    }
  }

  return <Card>
    <Text style={s.h2}>Create sponsor</Text>
    <Field label="Name" value={name} onChangeText={setName} maxLength={120} editable={!saving}/>
    <Field label="Business (optional)" value={business} onChangeText={setBusiness} maxLength={120} editable={!saving}/>
    <Field label="Website (optional)" value={website} onChangeText={setWebsite} placeholder="example.co.za"
      keyboardType="url" autoCapitalize="none" autoCorrect={false} maxLength={2048} editable={!saving}/>
    {feedback?<Text accessibilityLiveRegion="polite" style={[s.body,{color:feedback.error?colors.error:colors.primary}]}>{feedback.text}</Text>:null}
    <Button title={saving?'Saving…':'Save sponsor'} disabled={saving} onPress={save}/>
  </Card>;
}
