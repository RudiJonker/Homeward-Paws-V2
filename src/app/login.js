import {useState} from 'react';
import {Platform,Text} from 'react-native';
import {router} from 'expo-router';
import {Screen,Button,Field,PasswordField,styles as s} from '../ui';
import {supabase} from '../supabase';
import {useAuth} from '../auth';
import {colors} from '../theme';
import {useGoogleSignIn} from '../google-sign-in';

export default function Login(){
  const {pendingAction,setPendingAction,setPendingVerificationEmail,refreshProfile}=useAuth();
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const continueWithGoogle=useGoogleSignIn({busy,setBusy,setMessage});
  async function submit(){
    setBusy(true);setMessage('');
    const normalized=email.trim().toLowerCase();
    const {data,error}=await supabase.auth.signInWithPassword({email:normalized,password});
    if(error){
      setBusy(false);
      if(error.code==='email_not_confirmed'){
        await setPendingVerificationEmail(normalized);
        return router.push({pathname:'/verify-email',params:{email:normalized}});
      }
      return setMessage(error.message);
    }
    let p;
    try{p=await refreshProfile(data.user.id,{reuse:true})}
    catch(error){setBusy(false);return setMessage(`Signed in, but the profile could not be loaded: ${error.message}`)}
    const target=p?.profile_completed?(pendingAction?.route||'/home'):'/complete-profile';
    const destination=pendingAction?.draft?{pathname:target,params:pendingAction.draft}:target;
    if(p?.profile_completed)await setPendingAction(null);
    setBusy(false);router.replace(destination);
  }
  return <Screen title="Welcome back" lead="Log in to manage your pets and missing alerts.">
    <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/>
    <PasswordField label="Password" value={password} onChangeText={setPassword} autoComplete="current-password"/>
    {message?<Text style={[s.body,{color:colors.error}]}>{message}</Text>:null}
    <Button title={busy?'Logging in…':'Log in'} disabled={busy} onPress={submit}/>
    <Button title="Forgot password?" kind="secondary" disabled={busy} onPress={()=>router.push('/forgot-password')}/>
    {Platform.OS==='android'?<Button title="Continue with Google" kind="secondary" iconSource={require('../../assets/google-g.png')} disabled={busy} onPress={continueWithGoogle}/>:null}
  </Screen>;
}
