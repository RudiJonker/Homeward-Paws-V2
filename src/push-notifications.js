import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import {AndroidImportance} from 'expo-notifications';
import {Platform} from 'react-native';
import {supabase} from './supabase';

const SAVED_TOKEN='hpv2:expo-push-token';

export function getExpoProjectId(){
  return Constants?.expoConfig?.extra?.eas?.projectId??Constants?.easConfig?.projectId??null;
}

export async function registerCurrentDeviceForPush(){
  const projectId=getExpoProjectId();
  if(!projectId||!supabase||!['android','ios'].includes(Platform.OS))return {status:'not-configured'};

  if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('community-updates',{
    name:'Community updates',
    description:'Contact requests and important updates about pet reports.',
    importance:AndroidImportance.HIGH,
    vibrationPattern:[0,250,250,250],
    lightColor:'#27877D',
  });

  const current=await Notifications.getPermissionsAsync();
  const permission=current.status==='granted'?current:await Notifications.requestPermissionsAsync();
  if(permission.status!=='granted')return {status:'denied'};

  const token=(await Notifications.getExpoPushTokenAsync({projectId})).data;
  const {error}=await supabase.rpc('register_push_notification_token',{token,device_platform:Platform.OS});
  if(error)throw error;
  await AsyncStorage.setItem(SAVED_TOKEN,token);
  return {status:'registered',token};
}

export async function unregisterCurrentDeviceFromPush(signal){
  const token=await AsyncStorage.getItem(SAVED_TOKEN);
  if(!token||!supabase)return;
  const {error}=await supabase.rpc('unregister_push_notification_token',{token}).abortSignal(signal);
  if(error)throw error;
  await AsyncStorage.removeItem(SAVED_TOKEN);
}
