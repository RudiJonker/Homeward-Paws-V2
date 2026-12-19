import {Pressable,StyleSheet,Text,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {openWebsite,sponsorshipUrl} from '../sponsorship';
import {colors,radius,spacing} from '../theme';

// Shown only while there is no AdMob ad to display.
export default function SponsorBanner(){
  return <Pressable accessibilityRole="link" accessibilityLabel="Support Homeward Paws. Become a sponsor" onPress={()=>openWebsite(sponsorshipUrl)} style={({pressed})=>[local.banner,pressed&&{opacity:.82}]}>
    <MaterialCommunityIcons name="hand-heart-outline" size={26} color={colors.primary}/>
    <View style={local.copy}>
      <Text style={local.title} numberOfLines={1}>Support Homeward Paws</Text>
      <Text style={local.link} numberOfLines={1}>Become a sponsor</Text>
    </View>
    <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary}/>
  </Pressable>;
}

const local=StyleSheet.create({
  banner:{height:50,width:320,maxWidth:'100%',alignSelf:'center',flexDirection:'row',alignItems:'center',gap:spacing.md,paddingHorizontal:spacing.md,backgroundColor:colors.primaryLight,borderWidth:1,borderColor:colors.primary,borderRadius:radius.sm},
  copy:{flex:1},
  title:{fontFamily:'Nunito_700Bold',fontSize:14,lineHeight:18,color:colors.text},
  link:{fontFamily:'Nunito_700Bold',fontSize:13,lineHeight:17,color:colors.primary},
});
