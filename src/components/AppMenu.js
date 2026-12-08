import {useState} from 'react';
import {Alert,Modal,Pressable,ScrollView,Share,StyleSheet,Text,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {nativeApplicationVersion} from 'expo-application';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import {router} from 'expo-router';
import {useStore} from '../store';
import {useAuth} from '../auth';
import {useAdminAccess} from '../use-admin-access';
import {openAdPrivacyChoices,useAdConsent} from '../ad-consent';
import {supabase} from '../supabase';
import {colors,radius,spacing} from '../theme';

const privacyUrl='https://homewardpaws.org.za/privacy-policy.html';
const appDownloadUrl='https://play.google.com/store/apps/details?id=za.org.homewardpaws.app';

function MenuItem({icon,label,onPress,danger,disabled,badge=0}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[local.menuItem,pressed&&{opacity:.65},disabled&&{opacity:.45}]}><MaterialCommunityIcons name={icon} size={23} color={danger?colors.error:colors.primary}/><Text style={[local.body,{flex:1,color:danger?colors.error:colors.text}]}>{label}</Text>{badge?<View style={local.badge}><Text style={local.badgeText}>{badge>99?'99+':badge}</Text></View>:null}<MaterialCommunityIcons name="chevron-right" size={23} color={colors.muted}/></Pressable>}

export default function AppMenu(){
  const appVersion=nativeApplicationVersion??Constants.expoConfig?.version;
  const {session,signOut}=useAuth();
  const {pendingContactCount}=useStore();
  const [menuOpen,setMenuOpen]=useState(false),[deleting,setDeleting]=useState(false);
  const adminAccess=useAdminAccess(menuOpen);
  const showAdPrivacyChoices=useAdConsent()?.privacyOptionsRequirementStatus==='REQUIRED';
  function go(path){setMenuOpen(false);router.push(path)}
  async function openPrivacy(){
    setMenuOpen(false);
    try{await Linking.openURL(privacyUrl)}
    catch{Alert.alert('Could not open the Privacy Policy','Please try again.')}
  }
  async function openAdPrivacy(){
    setMenuOpen(false);
    try{await openAdPrivacyChoices()}
    catch{Alert.alert('Could not open ad privacy choices','Please try again.')}
  }
  async function shareApp(){
    try{
      await Share.share({message:`Help bring missing pets home! Download Homeward Paws on Google Play:\n${appDownloadUrl}`});
      setMenuOpen(false);
    }catch{
      Alert.alert('Could not share Homeward Paws','Please try again.');
    }
  }
  async function removeStorageFolder(bucket){
    const {data,error}=await supabase.storage.from(bucket).list(session.user.id,{limit:1000});if(error)throw error;
    const paths=(data||[]).filter(item=>item.name).map(item=>`${session.user.id}/${item.name}`);
    if(paths.length){const {error:removeError}=await supabase.storage.from(bucket).remove(paths);if(removeError)throw removeError}
  }
  async function deleteAccount(){
    setDeleting(true);
    try{
      await removeStorageFolder('animal-photos');await removeStorageFolder('avatars');
      const {error}=await supabase.rpc('delete_my_account');if(error)throw error;
      await supabase.auth.signOut({scope:'local'});router.replace('/');
    }catch(error){setDeleting(false);Alert.alert('Account could not be deleted',error.message)}
  }
  function confirmDelete(){
    setMenuOpen(false);
    Alert.alert('Delete your account?','This removes your profile, pets and stored photos. This action cannot be undone.',[
      {text:'Cancel',style:'cancel'},
      {text:'Continue',style:'destructive',onPress:()=>Alert.alert('Permanently delete account?','This is your final confirmation. Your Homeward Paws account will be permanently deleted.',[
        {text:'Keep account',style:'cancel'},
        {text:'Delete permanently',style:'destructive',onPress:deleteAccount},
      ],{cancelable:false})},
    ]);
  }
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Open menu${pendingContactCount?`, ${pendingContactCount} pending contact requests`:''}`} onPress={()=>setMenuOpen(true)} style={local.menuButton}><MaterialCommunityIcons name="menu" size={30} color={colors.text}/>{pendingContactCount?<View style={[local.badge,local.menuBadge]}><Text style={local.badgeText}>{pendingContactCount>99?'99+':pendingContactCount}</Text></View>:null}</Pressable>
    <Modal visible={menuOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={()=>setMenuOpen(false)}>
      <Pressable style={local.backdrop} onPress={()=>setMenuOpen(false)}><Pressable style={local.menu} onPress={()=>{}}>
        <View style={local.menuHeader}><Text style={local.heading}>Menu</Text><Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={()=>setMenuOpen(false)} hitSlop={8}><MaterialCommunityIcons name="close" size={27} color={colors.text}/></Pressable></View>
        <ScrollView style={local.menuScroll} contentContainerStyle={local.menuItems}>
          {session&&<>
            <MenuItem icon="account-edit-outline" label="Edit My Profile" onPress={()=>go('/complete-profile')}/>
            <MenuItem icon="paw" label="Add Pet" onPress={()=>go('/animal/new')}/>
            <MenuItem icon="alert-circle-outline" label="My Reports" badge={pendingContactCount} onPress={()=>go('/my-reports')}/>
            <MenuItem icon="history" label="Past Cases" onPress={()=>go('/past-cases')}/>
          </>}
          <MenuItem icon="handshake-outline" label="Our Sponsors" onPress={()=>go('/sponsors')}/>
          <MenuItem icon="shield-outline" label="Privacy" onPress={openPrivacy}/>
          <MenuItem icon="help-circle-outline" label="Help" onPress={()=>go('/help')}/>
          {showAdPrivacyChoices?<MenuItem icon="shield-check-outline" label="Ad privacy choices" onPress={openAdPrivacy}/>:null}
          <MenuItem icon="share-variant-outline" label="Share App" onPress={shareApp}/>
          {session?<>
            {adminAccess==='allowed'?<MenuItem icon="shield-account-outline" label="Admin" onPress={()=>go('/admin')}/>:null}
            <View style={local.divider}/>
            <MenuItem icon="logout" label="Log Out" onPress={async()=>{setMenuOpen(false);await signOut();router.replace('/')}}/>
            <MenuItem icon="delete-alert-outline" label={deleting?'Deleting account…':'Delete Account'} danger disabled={deleting} onPress={confirmDelete}/>
          </>:<>
            <MenuItem icon="login" label="Log in" onPress={()=>go('/login')}/>
            <MenuItem icon="account-plus-outline" label="Create account" onPress={()=>go('/signup')}/>
          </>}
          {appVersion&&<>
            <View style={local.divider}/>
            <View style={local.menuItem}>
              <MaterialCommunityIcons name="information-outline" size={23} color={colors.primary}/>
              <Text style={[local.body,{color:colors.text}]}>App version {appVersion}</Text>
            </View>
          </>}
        </ScrollView>
      </Pressable></Pressable>
    </Modal>
  </>;
}

const local=StyleSheet.create({
  body:{fontFamily:'Nunito_400Regular',fontSize:15,lineHeight:22},
  heading:{fontFamily:'Nunito_700Bold',fontSize:17,lineHeight:22,color:colors.text},
  menuButton:{width:48,height:48,borderRadius:radius.pill,alignItems:'center',justifyContent:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},menuBadge:{position:'absolute',right:-5,top:-6},badge:{minWidth:22,height:22,paddingHorizontal:6,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:colors.error},badgeText:{fontFamily:'Nunito_800ExtraBold',fontSize:11,color:'white'},
  backdrop:{flex:1,backgroundColor:'rgba(20,34,49,.42)',alignItems:'flex-end',paddingTop:64,paddingRight:16,paddingBottom:48},menu:{width:'86%',maxWidth:380,flexShrink:1,backgroundColor:colors.surface,borderRadius:radius.lg,padding:spacing.lg,gap:4,shadowColor:colors.text,shadowOpacity:.2,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:8},
  menuScroll:{flexGrow:0,flexShrink:1},menuItems:{gap:4},
  menuHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:8,paddingBottom:8},menuItem:{minHeight:54,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:10,borderRadius:radius.sm},divider:{height:1,backgroundColor:colors.border,marginVertical:6},
});
