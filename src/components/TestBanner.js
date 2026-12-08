import {useEffect,useState} from 'react';
import {Platform,StyleSheet,useWindowDimensions,View} from 'react-native';
import {useIsFocused} from 'expo-router';
import {spacing} from '../theme';
import {loadAdsSdk,prepareAdConsent,useAdConsent} from '../ad-consent';

let sdkReady;

const productionBannerIds = {
  browse: 'ca-app-pub-3936062091516634/6263006969',
  following: 'ca-app-pub-3936062091516634/4221286654',
  sponsors: 'ca-app-pub-3936062091516634/5552173489',
  reportDetails: 'ca-app-pub-3936062091516634/2413380969',
};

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

export default function TestBanner({placement,fallback}){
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
      if(__DEV__)console.warn('Ad SDK could not load:',error.message);
      setFailed(true);
    });
    return ()=>{active=false};
  },[canShow,adsAllowed]);

  if(!canShow||!adsAllowed||!sdk||failed)return fallback;
  const {BannerAd,BannerAdSize,TestIds}=sdk;
  const unitId=__DEV__?TestIds.BANNER:productionBannerIds[placement];
  if(!unitId)return fallback;
  return <View style={local.banner}>
    <BannerAd unitId={unitId} size={BannerAdSize.BANNER}
      requestOptions={{requestNonPersonalizedAdsOnly:true}}
      onAdFailedToLoad={error=>{
        if(__DEV__)console.warn('Banner ad could not load:',error.message);
        setFailed(true);
      }}/>
  </View>;
}

const local=StyleSheet.create({
  banner:{alignItems:'center',minHeight:50},
});
