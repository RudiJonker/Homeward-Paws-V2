import {useEffect,useRef,useState} from 'react';
import {Alert,Image,Keyboard,KeyboardAvoidingView,Platform,Pressable,RefreshControl,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {router,useSegments} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useAuth} from './auth';
import {useStore} from './store';
import AppMenu from './components/AppMenu';
import TestBanner from './components/TestBanner';
import {colors,radius,spacing} from './theme';

const navItems=[['home','home','Home'],['browse','magnify','Browse'],['report','paw','Report'],['following','heart-outline','Following'],['profile','account','Profile']];
function DetailTabs(){const insets=useSafeAreaInsets(),{pendingContactCount}=useStore();return <View style={[s.detailTabs,{paddingBottom:Math.max(insets.bottom,8)}]}>{navItems.map(([route,icon,label])=><Pressable key={route} style={s.detailTab} onPress={()=>router.replace(`/${route}`)}><View><MaterialCommunityIcons name={icon} size={route==='report'?28:24} color={colors.muted}/>{route==='profile'&&pendingContactCount?<View style={s.navBadge}><Text style={s.navBadgeText}>{pendingContactCount>99?'99+':pendingContactCount}</Text></View>:null}</View><Text style={s.detailTabText}>{label}</Text></Pressable>)}</View>}
export function Screen({children,title,lead,onRefresh,bannerPlacement,titleContent,contentStyle}){
  const segments=useSegments(),{session,profile}=useAuth(),inTabs=segments[0]==='(tabs)',isRequiredProfile=segments[0]==='complete-profile'&&!profile?.profile_completed,showTabs=!inTabs&&!!session&&!isRequiredProfile;
  const [keyboardVisible,setKeyboardVisible]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const refreshInProgress=useRef(false);
  async function refresh(){
    if(refreshInProgress.current)return;
    refreshInProgress.current=true;
    setRefreshing(true);
    try{await onRefresh()}
    catch{Alert.alert('Could not refresh','Please check your connection and try again.')}
    finally{refreshInProgress.current=false;setRefreshing(false)}
  }
  useEffect(()=>{
    const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboardVisible(true));
    const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboardVisible(false));
    return()=>{show.remove();hide.remove()};
  },[]);
  const bottomPadding=keyboardVisible?(showTabs?180:140):(showTabs?96:48);
  const heading=inTabs?<View style={s.tabTitleRow}>
    {titleContent?<View style={s.tabTitle}>{titleContent}</View>:<Text style={[s.h1,s.tabTitle]}>{title}</Text>}
    <AppMenu/>
  </View>:title&&<Text style={s.h1}>{title}</Text>;
  const bannerPlaceholder=<View style={s.bannerPlaceholder}>
    <Text style={s.muted}>Ad space</Text>
  </View>;
  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?88:0}>
    {bannerPlacement?<View style={[s.bannerHeader,inTabs&&s.tabBannerHeader]}>
      {inTabs?heading:null}
      <TestBanner placement={bannerPlacement} fallback={bannerPlaceholder}/>
    </View>:null}
    <ScrollView style={s.screen} contentContainerStyle={[s.content,{paddingBottom:bottomPadding},contentStyle]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets refreshControl={onRefresh?<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary}/>:undefined}>
    {bannerPlacement&&inTabs?null:heading}{lead&&<Text style={s.lead}>{lead}</Text>}{children}
    </ScrollView>
    {showTabs?<DetailTabs/>:null}
  </KeyboardAvoidingView>;
}
export function Card({children,style}){return <View style={[s.card,style]}>{children}</View>}
export function Button({title,onPress,kind='primary',icon,iconSource,disabled}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,kind==='secondary'&&s.secondary,kind==='danger'&&s.danger,pressed&&s.pressed,disabled&&s.disabled]}>{iconSource?<Image source={iconSource} style={s.buttonIcon} resizeMode="contain" accessible={false}/>:icon&&<MaterialCommunityIcons name={icon} size={20} color={kind==='primary'?'white':kind==='danger'?colors.error:colors.primary}/>}<Text style={[s.buttonText,kind!=='primary'&&{color:kind==='danger'?colors.error:colors.primary}]}>{title}</Text></Pressable>}
export function Field({label,value,onChangeText,placeholder,multiline,...props}){return <View style={{gap:6}}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} style={[s.input,multiline&&{height:92,textAlignVertical:'top'}]} {...props}/></View>}
export function PasswordField({label,value,onChangeText,autoComplete}){const [visible,setVisible]=useState(false);return <View style={{gap:6}}><Text style={s.label}>{label}</Text><View style={s.passwordWrap}><TextInput value={value} onChangeText={onChangeText} secureTextEntry={!visible} autoComplete={autoComplete} autoCapitalize="none" style={s.passwordInput}/><Pressable accessibilityRole="button" accessibilityLabel={`${visible?'Hide':'Show'} ${label.toLowerCase()}`} hitSlop={8} onPress={()=>setVisible(current=>!current)} style={s.passwordToggle}><MaterialCommunityIcons name={visible?'eye-off-outline':'eye-outline'} size={22} color={colors.primary}/><Text style={s.passwordToggleText}>{visible?'Hide':'Show'}</Text></Pressable></View></View>}
export function Status({value='missing'}){const safe=value==='safe'||value==='reunited'||value==='found'||value==='resolved',sighted=value==='sighted';const tint=safe?colors.reunitedTint:sighted?colors.sightingTint:colors.missingTint,color=safe?colors.reunited:sighted?colors.sighting:colors.missing,textColor=safe?colors.reunited:sighted?colors.sighting:colors.missingText;return <View style={[s.chip,{backgroundColor:tint}]}><MaterialCommunityIcons name={safe?'home-heart':sighted?'eye':'alert-circle'} size={15} color={color}/><Text style={[s.chipText,{color:textColor}]}>{value==='closed'?'CLOSED':value.toUpperCase()}</Text></View>}
export function AlertCard({alert,onPress,noticeCount=0,compact=false,responseCount=0}){return <Pressable onPress={onPress} style={[s.card,s.listCard,compact&&s.compactAlertCard]}><Image source={alert.photo} style={[s.thumbnail,compact&&s.compactAlertThumbnail]}/><View style={[s.listBody,compact&&s.compactAlertBody]}><View style={s.row}><Status value={alert.status}/><Text style={s.ref}>{alert.id}</Text></View><Text style={s.h2}>{alert.name}</Text><Text style={s.body} numberOfLines={compact?1:2}>{alert.type} · {alert.area}</Text>{compact&&responseCount>0?<Text style={s.muted}>{responseCount} {responseCount===1?'response':'responses'}</Text>:null}{noticeCount?<View style={s.requestNotice}><MaterialCommunityIcons name="message-alert" size={15} color={colors.error}/><Text style={s.requestNoticeText}>{noticeCount} contact {noticeCount===1?'request':'requests'}</Text></View>:null}</View><MaterialCommunityIcons name="chevron-right" size={28} color={colors.muted}/></Pressable>}

const s=StyleSheet.create({
  compactAlertCard:{minHeight:84,padding:10,gap:10},
  compactAlertThumbnail:{width:60,height:60},
  compactAlertBody:{gap:3},
  screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,paddingBottom:48,gap:spacing.lg},
  detailTabs:{minHeight:64,flexDirection:'row',paddingTop:7,backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.border},detailTab:{flex:1,alignItems:'center',justifyContent:'center',gap:2},detailTabText:{fontFamily:'Nunito_700Bold',fontSize:11,color:colors.muted},navBadge:{position:'absolute',right:-13,top:-7,minWidth:18,height:18,paddingHorizontal:4,borderRadius:9,alignItems:'center',justifyContent:'center',backgroundColor:colors.error},navBadgeText:{fontFamily:'Nunito_800ExtraBold',fontSize:10,color:'white'},
  h1:{fontFamily:'Nunito_800ExtraBold',fontSize:28,lineHeight:34,color:colors.text},h2:{fontFamily:'Nunito_700Bold',fontSize:17,lineHeight:22,color:colors.text},lead:{fontFamily:'Nunito_400Regular',fontSize:15,lineHeight:22,color:colors.muted,marginTop:-8},body:{fontFamily:'Nunito_400Regular',fontSize:15,lineHeight:22,color:colors.text},muted:{fontFamily:'Nunito_600SemiBold',fontSize:13,lineHeight:18,color:colors.muted},
  card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,padding:spacing.lg,gap:spacing.md,shadowColor:colors.text,shadowOpacity:.07,shadowRadius:10,shadowOffset:{width:0,height:3},elevation:2},listCard:{minHeight:132,flexDirection:'row',alignItems:'center',padding:12},listBody:{flex:1,gap:8},thumbnail:{width:104,height:104,borderRadius:radius.md,resizeMode:'cover',backgroundColor:colors.surfaceMuted},
  tabTitleRow:{flexDirection:'row',alignItems:'center',gap:spacing.md},tabTitle:{flex:1},
  bannerHeader:{paddingHorizontal:spacing.sm,gap:spacing.sm},
  tabBannerHeader:{paddingTop:spacing.xl,paddingHorizontal:spacing.xl},
  bannerPlaceholder:{height:50,width:320,maxWidth:'100%',alignSelf:'center',alignItems:'center',justifyContent:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},
  buttonIcon:{width:20,height:20},
  button:{minHeight:52,borderRadius:radius.md,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center',paddingHorizontal:16,flexDirection:'row',gap:8},secondary:{backgroundColor:colors.surface,borderWidth:1.5,borderColor:colors.primary},danger:{backgroundColor:colors.surface,borderWidth:1.5,borderColor:colors.error},pressed:{opacity:.82},disabled:{opacity:.45},buttonText:{fontFamily:'Nunito_700Bold',fontSize:16,color:'white'},
  label:{fontFamily:'Nunito_700Bold',fontSize:13,color:colors.text},input:{minHeight:52,borderRadius:radius.sm,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,padding:14,fontFamily:'Nunito_400Regular',fontSize:15,color:colors.text},passwordWrap:{minHeight:52,borderRadius:radius.sm,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,flexDirection:'row',alignItems:'center'},passwordInput:{flex:1,minHeight:50,paddingHorizontal:14,fontFamily:'Nunito_400Regular',fontSize:15,color:colors.text},passwordToggle:{minHeight:50,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:5},passwordToggleText:{fontFamily:'Nunito_700Bold',fontSize:13,color:colors.primary},photo:{width:'100%',height:220,borderRadius:radius.lg,resizeMode:'cover',backgroundColor:colors.surfaceMuted},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},chip:{alignSelf:'flex-start',borderRadius:radius.pill,paddingHorizontal:10,paddingVertical:6,flexDirection:'row',alignItems:'center',gap:5},chipText:{fontFamily:'Nunito_800ExtraBold',fontSize:11,letterSpacing:.5},ref:{fontFamily:'Nunito_700Bold',fontSize:12,color:colors.muted},requestNotice:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:8,paddingVertical:4,borderRadius:radius.pill,backgroundColor:colors.missingTint},requestNoticeText:{fontFamily:'Nunito_700Bold',fontSize:11,color:colors.error},
});
export {s as styles};
