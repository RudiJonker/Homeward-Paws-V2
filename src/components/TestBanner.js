import {useEffect,useState} from 'react';
import {Platform,StyleSheet,useWindowDimensions,View} from 'react-native';
import {useIsFocused} from 'expo-router';
import {spacing} from '../theme';
import {loadAdsSdk,prepareAdConsent,useAdConsent} from '../ad-consent';

// How long to wait before asking AdMob again after it had no ad to show.
const RETRY_DELAY=60*1000;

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

// The fallback covers the slot only until an ad loads, and AdMob is asked again
// after each failure, so the fallback never keeps an ad from showing.
function LiveBanner({sdk,unitId,fallback}){
  const [loaded,setLoaded]=useState(false);
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const {BannerAd,BannerAdSize}=sdk;

  useEffect(()=>{
    if(loaded||!failed)return;
    const timer=setTimeout(()=>{
      setFailed(false);
      setAttempt(value=>value+1);
    },RETRY_DELAY);
    return ()=>clearTimeout(timer);
  },[loaded,failed]);

  return <View style={local.banner}>
    <BannerAd key={attempt} unitId={unitId} size={BannerAdSize.BANNER}
      requestOptions={{requestNonPersonalizedAdsOnly:true}}
      onAdLoaded={()=>setLoaded(true)}
      onAdFailedToLoad={error=>{
        if(__DEV__)console.warn('Banner ad could not load:',error.message);
        setFailed(true);
      }}/>
    {loaded?null:<View style={local.fallback}>{fallback}</View>}
  </View>;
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
  const unitId=__DEV__?sdk.TestIds.BANNER:productionBannerIds[placement];
  if(!unitId)return fallback;
  return <LiveBanner sdk={sdk} unitId={unitId} fallback={fallback}/>;
}

const local=StyleSheet.create({
  banner:{alignItems:'center',minHeight:50},
  fallback:{position:'absolute',top:0,left:0,right:0},
});
