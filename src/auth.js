import AsyncStorage from '@react-native-async-storage/async-storage';
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {supabase} from './supabase';
import {unregisterCurrentDeviceFromPush} from './push-notifications';

const C=createContext(null),PENDING='hpv2:pending-action',PENDING_EMAIL='hpv2:pending-verification-email';

export function AuthProvider({children}){
  const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[loading,setLoading]=useState(true),[pendingAction,setPendingState]=useState(null),[pendingVerificationEmail,setPendingEmailState]=useState('');
  const activeUserId=useRef(null);
  const profileRequest=useRef(null);
  const refreshProfile=useCallback(async (userId,{reuse=false}={})=>{
    if(!supabase||!userId){setProfile(null);return null}
    if(reuse&&profileRequest.current?.userId===userId)return profileRequest.current.promise;
    const promise=(async()=>{
      const {data,error}=await supabase.from('profiles').select('*').eq('id',userId).maybeSingle();
      if(error)throw error;
      if(activeUserId.current===userId&&profileRequest.current?.promise===promise)setProfile(data);
      return data;
    })();
    profileRequest.current={userId,promise};
    try{return await promise}finally{
      if(profileRequest.current?.promise===promise)profileRequest.current=null;
    }
  },[]);
  useEffect(()=>{
    let live=true;
    Promise.all([supabase.auth.getSession(),AsyncStorage.getItem(PENDING),AsyncStorage.getItem(PENDING_EMAIL)]).then(async([{data},saved,savedEmail])=>{
      if(!live)return;
      const next=data.session;
      activeUserId.current=next?.user.id||null;
      setSession(next);setProfile(null);
      if(saved)try{setPendingState(JSON.parse(saved))}catch{}
      if(savedEmail)setPendingEmailState(savedEmail);
      if(next)try{await refreshProfile(next.user.id,{reuse:true})}catch{}
      if(live)setLoading(false);
    });
    const {data}=supabase.auth.onAuthStateChange((_event,next)=>{
      const userId=next?.user.id||null;
      const changed=activeUserId.current!==userId;
      activeUserId.current=userId;
      setSession(next);
      if(changed){profileRequest.current=null;setProfile(null)}
      if(changed&&userId)setTimeout(()=>{
        if(live&&activeUserId.current===userId)refreshProfile(userId,{reuse:true}).catch(()=>{});
      },0);
    });
    return()=>{live=false;data.subscription.unsubscribe()};
  },[refreshProfile]);
  const setPendingAction=useCallback(async value=>{
    setPendingState(value);
    if(value)await AsyncStorage.setItem(PENDING,JSON.stringify(value));
    else await AsyncStorage.removeItem(PENDING);
  },[]);
  const setPendingVerificationEmail=useCallback(async value=>{
    const normalized=value?.trim().toLowerCase()||'';
    setPendingEmailState(normalized);
    if(normalized)await AsyncStorage.setItem(PENDING_EMAIL,normalized);
    else await AsyncStorage.removeItem(PENDING_EMAIL);
  },[]);
  const signOut=useCallback(async()=>{
    const controller=new AbortController();
    let timeout;
    try{
      await Promise.race([
        unregisterCurrentDeviceFromPush(controller.signal),
        new Promise(resolve=>{timeout=setTimeout(()=>{controller.abort();resolve()},2000)}),
      ]);
    }catch{}finally{clearTimeout(timeout)}
    const {error}=await supabase.auth.signOut();
    if(error)throw error;
    setPendingState(null);
    await AsyncStorage.removeItem(PENDING);
  },[]);
  const value=useMemo(()=>({session,profile,loading,refreshProfile,pendingAction,setPendingAction,pendingVerificationEmail,setPendingVerificationEmail,signOut}),[session,profile,loading,refreshProfile,pendingAction,setPendingAction,pendingVerificationEmail,setPendingVerificationEmail,signOut]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useAuth(){return useContext(C)}
