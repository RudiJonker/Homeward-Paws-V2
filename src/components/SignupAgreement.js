import {Pressable,StyleSheet,Text,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Linking from 'expo-linking';
import {styles as s} from '../ui';
import {colors} from '../theme';

const TERMS_URL='https://homewardpaws.org.za/terms.html';
const PRIVACY_URL='https://homewardpaws.org.za/privacy-policy.html';

export default function SignupAgreement({agreed,setAgreed,busy,setMessage}){
  async function openPolicy(url){
    try{await Linking.openURL(url)}
    catch{setMessage('Could not open the link. Please try again.')}
  }
  return (
    <View style={local.agreement}>
      <View style={local.links}>
        <Pressable accessibilityRole="link" onPress={()=>openPolicy(TERMS_URL)} style={local.linkTarget}>
          <Text style={[s.body,local.link]}>Terms of Use</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={()=>openPolicy(PRIVACY_URL)} style={local.linkTarget}>
          <Text style={[s.body,local.link]}>Privacy Policy</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="checkbox" accessibilityState={{checked:agreed,disabled:busy}} disabled={busy} onPress={()=>setAgreed(value=>!value)} style={local.checkbox}>
        <MaterialCommunityIcons name={agreed?'checkbox-marked':'checkbox-blank-outline'} size={24} color={colors.primary}/>
        <Text style={[s.body,local.checkboxLabel]}>I agree to the Terms of Use and acknowledge the Privacy Policy.</Text>
      </Pressable>
    </View>
  );
}

const local=StyleSheet.create({
  agreement:{gap:4},
  links:{flexDirection:'row',flexWrap:'wrap',columnGap:20},
  linkTarget:{minHeight:44,justifyContent:'center'},
  link:{color:colors.primary,textDecorationLine:'underline'},
  checkbox:{flexDirection:'row',alignItems:'center',gap:10,minHeight:48},
  checkboxLabel:{flex:1},
});
