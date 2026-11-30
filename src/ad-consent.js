import {useSyncExternalStore} from 'react';

let sdkPromise;
let consentRequest;
let consentInfo=null;
const listeners=new Set();

function subscribe(listener){
  listeners.add(listener);
  return ()=>listeners.delete(listener);
}

function getConsentInfo(){
  return consentInfo;
}

function updateConsentInfo(info){
  consentInfo=info;
  listeners.forEach(listener=>listener());
}

export function useAdConsent(){
  return useSyncExternalStore(subscribe,getConsentInfo,getConsentInfo);
}

export function loadAdsSdk(){
  sdkPromise??=import('react-native-google-mobile-ads').catch(error=>{
    sdkPromise=undefined;
    throw error;
  });
  return sdkPromise;
}

export function prepareAdConsent(){
  consentRequest??=loadAdsSdk().then(async ({AdsConsent,AdsConsentDebugGeography})=>{
    const deviceId=__DEV__?process.env.EXPO_PUBLIC_ADMOB_CONSENT_TEST_DEVICE_ID?.trim():null;
    const options=deviceId?{
      debugGeography:AdsConsentDebugGeography.EEA,
      testDeviceIdentifiers:[deviceId],
    }:undefined;
    updateConsentInfo(await AdsConsent.gatherConsent(options));
  }).catch(error=>{
    consentRequest=undefined;
    throw error;
  });
  return consentRequest;
}

export async function openAdPrivacyChoices(){
  const previous=consentInfo;
  if(previous?.privacyOptionsRequirementStatus!=='REQUIRED')return;
  updateConsentInfo(null);
  try{
    const {AdsConsent}=await loadAdsSdk();
    updateConsentInfo(await AdsConsent.showPrivacyOptionsForm());
  }catch(error){
    updateConsentInfo(previous);
    throw error;
  }
}
