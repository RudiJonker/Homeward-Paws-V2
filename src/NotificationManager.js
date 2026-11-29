import {useEffect} from 'react';
import * as Notifications from 'expo-notifications';
import {router,useRootNavigationState} from 'expo-router';
import {useAuth} from './auth';
import {useStore} from './store';
import {registerCurrentDeviceForPush} from './push-notifications';

export function NotificationManager(){
  const {session,profile,loading}=useAuth();
  const {loadAlerts}=useStore();
  const userId=session?.user.id;
  const navigationKey=useRootNavigationState()?.key;

  useEffect(()=>{
    if(session?.user.id&&profile?.profile_completed)registerCurrentDeviceForPush().catch(error=>console.warn('Push registration failed:',error.message));
  },[session?.user.id,profile?.profile_completed]);

  useEffect(()=>{
    if(loading||!navigationKey)return;
    const refreshRequests=()=>loadAlerts().catch(()=>{});
    function openRequest(response){
      const data=response?.notification.request.content.data;
      if(data?.type!=='missing-contact-request')return;
      Notifications.clearLastNotificationResponse();
      if(!userId||data.recipientId!==userId)return;
      if(typeof data.requestId!=='string'||!/^([0-9a-f]{8}-)([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(data.requestId))return;
      refreshRequests();
      router.push({pathname:'/contact/[id]',params:{id:data.requestId}});
    }
    const subscription=Notifications.addNotificationResponseReceivedListener(openRequest);
    const received=Notifications.addNotificationReceivedListener(notification=>{
      const data=notification.request.content.data;
      if(userId&&data?.type==='missing-contact-request'&&data.recipientId===userId)refreshRequests();
    });
    openRequest(Notifications.getLastNotificationResponse());
    return()=>{subscription.remove();received.remove()};
  },[loading,navigationKey,userId,loadAlerts]);

  return null;
}
