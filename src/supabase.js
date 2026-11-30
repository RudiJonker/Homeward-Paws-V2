import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient} from '@supabase/supabase-js';
import {CryptoDigestAlgorithm,digest,getRandomValues} from 'expo-crypto';
import {Platform} from 'react-native';
import 'react-native-url-polyfill/auto';

// Supabase uses Web Crypto to generate and hash its PKCE verifier.
if(Platform.OS!=='web'){
  globalThis.crypto??={};
  globalThis.crypto.getRandomValues??=getRandomValues;
  globalThis.crypto.subtle??={
    digest(algorithm,data){
      if(algorithm!=='SHA-256')throw new Error('Unsupported digest algorithm.');
      return digest(CryptoDigestAlgorithm.SHA256,data);
    },
  };
}

const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const supabase=url&&key?createClient(url,key,{auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,flowType:'pkce'}}):null;
