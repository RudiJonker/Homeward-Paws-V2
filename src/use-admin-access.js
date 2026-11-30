import {useEffect,useState} from 'react';
import {useAuth} from './auth';
import {supabase} from './supabase';

export function useAdminAccess(enabled=true){
  const {session}=useAuth();
  const userId=session?.user.id;
  const [result,setResult]=useState(null);

  useEffect(()=>{
    setResult(null);
    if(!enabled||!userId)return;
    const controller=new AbortController();
    supabase.rpc('is_app_admin').abortSignal(controller.signal).then(({data,error})=>{
      if(!controller.signal.aborted)setResult({userId,allowed:!error&&data===true,error:Boolean(error)});
    });
    return ()=>controller.abort();
  },[enabled,userId]);

  if(!enabled||!userId)return 'denied';
  if(result?.userId!==userId)return 'loading';
  if(result.error)return 'error';
  return result.allowed?'allowed':'denied';
}
