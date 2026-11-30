import {useEffect,useState} from 'react';
import {Platform,StyleSheet,useWindowDimensions,View} from 'react-native';
import {useIsFocused} from 'expo-router';
import {spacing} from '../theme';
import {loadAdsSdk,prepareAdConsent,useAdConsent} from '../ad-consent';

let sdkReady;

function loadSdk(){
  sdkReady??=loadAdsSdk().then(async sdk=>{
    await sdk.default().initialize();
    return sdk;
  }).catch(error=>{
    sdkReady=undefined;
    throw error;
  });
  return sdkReady;
}

export default function TestBanner({fallback}){
  const isFocused=useIsFocused();
  const {width}=useWindowDimensions();
  const canShow=Platform.OS==='android'&&isFocused&&width>=320+2*spacing.xl;
  const adsAllowed=useAdConsent()?.canRequestAds===true;
  const [sdk,setSdk]=useState(null);
  const [failed,setFailed]=useState(false);

  useEffect(()=>{
    if(!canShow)return;
    prepareAdConsent().catch(error=>{
      if(__DEV__)console.warn('Ad consent check failed:',error.message);
    });
  },[canShow]);

  useEffect(()=>{
    if(!canShow||!adsAllowed)return;
    let active=true;
    setFailed(false);
    loadSdk().then(value=>{if(active)setSdk(value)}).catch(error=>{
      if(!active)return;
      if(__DEV__)console.warn('Test ad SDK could not load:',error.message);
      setFailed(true);
    });
    return ()=>{active=false};
  },[canShow,adsAllowed]);

  if(!canShow||!adsAllowed||!sdk||failed)return fallback;
  const {BannerAd,BannerAdSize,TestIds}=sdk;
  return <View style={local.banner}>
    <BannerAd unitId={TestIds.BANNER} size={BannerAdSize.BANNER}
      requestOptions={{requestNonPersonalizedAdsOnly:true}}
      onAdFailedToLoad={error=>{
        if(__DEV__)console.warn('Test ad could not load:',error.message);
        setFailed(true);
      }}/>
  </View>;
}

const local=StyleSheet.create({
  banner:{alignItems:'center',minHeight:50},
});
