import * as WebBrowser from 'expo-web-browser';
import {router} from 'expo-router';
import {useRef} from 'react';
import {useAuth} from './auth';
import {supabase} from './supabase';

const redirectTo='homewardpaws://auth/google';

export function useGoogleSignIn({busy,setBusy,setMessage}){
  const inProgress=useRef(false);
  const {pendingAction,setPendingAction,setPendingVerificationEmail,refreshProfile}=useAuth();

  return async function continueWithGoogle(){
    if(busy||inProgress.current)return;
    inProgress.current=true;
    setBusy(true);
    setMessage('');
    try{
      const {data,error}=await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo,skipBrowserRedirect:true},
      });
      if(error||!data?.url)throw new Error('Could not start Google sign-in.');
      if(new URL(data.url).searchParams.get('code_challenge_method')?.toLowerCase()!=='s256'){
        throw new Error('Could not secure Google sign-in.');
      }

      const result=await WebBrowser.openAuthSessionAsync(data.url,redirectTo);
      if(result.type!=='success')return;

      const callback=new URL(result.url);
      const code=callback.searchParams.get('code');
      if(callback.protocol!=='homewardpaws:'||callback.host!=='auth'||callback.pathname!=='/google'||!code){
        throw new Error('Google sign-in could not be completed.');
      }

      const {data:signIn,error:exchangeError}=await supabase.auth.exchangeCodeForSession(code);
      if(exchangeError||!signIn?.user)throw new Error('Google sign-in could not be completed.');

      const profile=await refreshProfile(signIn.user.id,{reuse:true});
      await setPendingVerificationEmail('');
      if(!profile?.profile_completed){
        router.replace('/complete-profile');
        return;
      }

      const target=pendingAction?.route||'/home';
      await setPendingAction(null);
      router.replace(pendingAction?.draft?{pathname:target,params:pendingAction.draft}:target);
    }catch{
      setMessage('Could not finish Google sign-in. Please try again.');
    }finally{
      inProgress.current=false;
      setBusy(false);
    }
  };
}
