import {useEffect,useMemo,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {router} from 'expo-router';
import {Screen,Field,AlertCard,Button,styles as s} from '../../ui';
import {useStore} from '../../store';
import {useAuth} from '../../auth';
import {splitGeneralLocation} from '../../location';
import {colors,radius,spacing} from '../../theme';

const PROVINCES=['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','North West','Northern Cape','Western Cape'];
const TYPES=['All','Dog','Cat','Bird','Farm Animal','Horse','Other'];
const DATES=[['all','All'],['today','Today'],['7','7 days'],['30','30 days']];
const BROWSE_TABS=[['missing','Missing'],['found','Found'],['sighted','Sighted'],['reunited','Reunited']];
const RESULT_LABELS={missing:['missing pet','missing pets'],found:['found pet report','found pet reports'],sighted:['sighting report','sighting reports'],reunited:['reunited pet report','reunited pet reports']};
const RESULT_ICONS={missing:'map-search-outline',found:'home-search-outline',sighted:'eye-outline',reunited:'home-heart'};
const STANDARD_TYPES=TYPES.slice(1,-1);
const same=(a,b)=>(a||'').trim().toLowerCase()===(b||'').trim().toLowerCase();
const toOptions=values=>values.map(value=>({label:value,value}));
const NO_AREA={province:'',city:'',suburb:''};
const sameArea=(a,b)=>same(a.province,b.province)&&same(a.city,b.city)&&same(a.suburb,b.suburb);
const inArea=(report,area)=>(!area.province||same(report.province,area.province))&&(!area.city||same(report.city,area.city))&&(!area.suburb||same(report.suburb,area.suburb));
const unique=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b));

function Pill({label,selected,onPress}){return <Pressable onPress={onPress} style={[local.pill,selected&&local.pillSelected]}><Text style={[s.body,local.pillText,selected&&local.pillTextSelected]}>{label}</Text></Pressable>}
function BrowseTab({label,selected,onPress}){return <Pressable accessibilityRole="tab" accessibilityState={{selected}} onPress={onPress} style={[local.browseTab,selected&&local.browseTabSelected]}><Text style={[local.browseTabText,selected&&local.browseTabTextSelected]}>{label}</Text></Pressable>}
function AreaButton({label,accessibilityLabel,icon,selected,expanded,onPress}){return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{selected,expanded}} onPress={onPress} style={[local.areaButton,selected&&local.areaButtonSelected]}>{icon?<MaterialCommunityIcons name={icon} size={18} color={selected?'white':colors.primary}/>:null}<Text numberOfLines={1} style={[local.areaText,selected&&{color:'white'}]}>{label}</Text></Pressable>}
function OptionModal({title,visible,value,options,onChange,onClose}){
  return <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}><Pressable style={local.backdrop} onPress={onClose}><View style={local.modal}><Text style={s.h2}>{title}</Text><ScrollView style={{maxHeight:420}}>{options.map(option=><Pressable key={option.label} onPress={()=>{onChange(option.value);onClose()}} style={local.option}><Text style={[s.body,(value===option.value)&&{color:colors.primary,fontFamily:'Nunito_700Bold'}]}>{option.label}</Text>{value===option.value?<MaterialCommunityIcons name="check" size={22} color={colors.primary}/>:null}</Pressable>)}</ScrollView></View></Pressable></Modal>;
}
function SelectField({label,value,options,allLabel,onChange,disabled}){
  const [open,setOpen]=useState(false);
  return <>
    <View style={{gap:6}}><Text style={s.label}>{label}</Text><Pressable disabled={disabled} onPress={()=>setOpen(true)} style={[local.select,disabled&&{opacity:.45}]}><Text style={s.body}>{value||allLabel}</Text><MaterialCommunityIcons name="chevron-down" size={23} color={colors.muted}/></Pressable></View>
    <OptionModal title={label} visible={open} value={value} options={[{label:allLabel,value:''},...toOptions(options)]} onChange={onChange} onClose={()=>setOpen(false)}/>
  </>;
}

// The province a guest picks for Local. Kept in memory only, so it's forgotten when the app closes.
let rememberedProvince='';

export default function Browse(){
  const {alerts,foundReports,sightedReports,refreshReports}=useStore(),{profile}=useAuth(),profileLocation=splitGeneralLocation(profile);
  const [pickedProvince,setPickedProvince]=useState(rememberedProvince),[provinceOpen,setProvinceOpen]=useState(false);
  const hasSavedProvince=!!(profile?.id&&profileLocation.province);
  const home=hasSavedProvince?profileLocation:{...NO_AREA,province:pickedProvince};
  const [view,setView]=useState('missing');
  // null means nothing chosen yet: open on Local when it has reports, otherwise on All.
  const [chosenArea,setChosenArea]=useState(null);
  const [q,setQ]=useState(''),[filtersOpen,setFiltersOpen]=useState(false),[animalType,setAnimalType]=useState('All'),[dateRange,setDateRange]=useState('all');
  const filterNow=new Date();
  function reset(){setChosenArea(null);setAnimalType('All');setDateRange('all');setQ('')}
  useEffect(()=>{
    setChosenArea(null);setAnimalType('All');setDateRange('all');setQ('');
  },[profile?.id,profileLocation.province]);
  const reunionCutoff=filterNow.getTime()-60*24*60*60*1000;
  const activeByView=useMemo(()=>{
    const recentlyReunited=report=>report.status==='reunited'&&Date.parse(report.reunitedAt||report.updatedAt)>=reunionCutoff;
    if(view==='found')return foundReports.filter(report=>report.status==='found');
    if(view==='sighted')return sightedReports.filter(report=>report.status==='sighted');
    if(view==='reunited')return [
      ...alerts.filter(recentlyReunited),
      ...foundReports.filter(recentlyReunited).map(report=>({...report,standaloneFound:true})),
    ];
    return alerts.filter(report=>report.status==='missing');
  },[view,alerts,foundReports,sightedReports,reunionCutoff]);
  const localArea={...NO_AREA,province:home.province};
  const hasLocalReports=!!home.province&&activeByView.some(report=>inArea(report,localArea));
  const area=chosenArea??(hasLocalReports?localArea:NO_AREA);
  const {province,city,suburb}=area;
  const isAll=sameArea(area,NO_AREA),isLocal=!isAll&&sameArea(area,localArea);
  const cities=unique(activeByView.filter(report=>!province||same(report.province,province)).map(report=>report.city));
  const suburbs=unique(activeByView.filter(report=>(!province||same(report.province,province))&&(!city||same(report.city,city))).map(report=>report.suburb));
  // Everything except the area, so the Local and All counts match what each button will show.
  const matching=activeByView.filter(report=>{
    if(animalType!=='All'&&(animalType==='Other'?STANDARD_TYPES.some(type=>same(report.type,type)):!same(report.type,animalType)))return false;
    if(dateRange!=='all'){
      const created=Date.parse(view==='reunited'?(report.reunitedAt||report.updatedAt):report.createdAt);let threshold;
      if(dateRange==='today'){threshold=new Date(filterNow.getFullYear(),filterNow.getMonth(),filterNow.getDate()).getTime()}
      else threshold=filterNow.getTime()-Number(dateRange)*24*60*60*1000;
      if(!created||created<threshold)return false;
    }
    return `${report.name} ${report.type} ${report.description} ${report.area} ${report.id}`.toLowerCase().includes(q.trim().toLowerCase());
  });
  const localCount=matching.filter(report=>inArea(report,localArea)).length;
  const shown=matching.filter(report=>inArea(report,area)).sort((a,b)=>{
    if(view==='reunited')return Date.parse(b.reunitedAt||b.updatedAt||b.createdAt)-Date.parse(a.reunitedAt||a.updatedAt||a.createdAt);
    return new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime();
  });
  function chooseLocal(){
    if(!home.province||(isLocal&&!hasSavedProvince))setProvinceOpen(true);
    else setChosenArea(localArea);
  }
  function pickProvince(value){
    rememberedProvince=value;
    setPickedProvince(value);
    setChosenArea({...NO_AREA,province:value});
  }
  const otherFilters=[q.trim(),animalType!=='All',dateRange!=='all'].filter(Boolean).length;
  const filterCount=otherFilters+(isAll||isLocal?0:1);
  const areaName=isAll?'South Africa':[suburb,city,province].filter(Boolean).join(', ');
  const [singular,plural]=RESULT_LABELS[view];
  return <Screen title="Browse" bannerPlacement="browse" onRefresh={refreshReports}>
    <View accessibilityRole="tablist" style={local.browseTabs}>{BROWSE_TABS.map(([value,label])=><BrowseTab key={value} label={label} selected={view===value} onPress={()=>setView(value)}/>)}</View>
    <View style={local.areaRow}>
      <AreaButton label={home.province?`Local (${localCount})`:'Local'} accessibilityLabel={home.province?`Local, ${home.province}, ${localCount}`:'Local, choose your province'} icon={hasSavedProvince?undefined:'chevron-down'} selected={isLocal} onPress={chooseLocal}/>
      <AreaButton label={`All (${matching.length})`} accessibilityLabel={`All South Africa, ${matching.length}`} selected={isAll} onPress={()=>setChosenArea(NO_AREA)}/>
      <AreaButton label={filterCount?`Filters (${filterCount})`:'Filters'} icon={filtersOpen?'chevron-up':'filter-variant'} selected={filterCount>0} expanded={filtersOpen} onPress={()=>setFiltersOpen(value=>!value)}/>
    </View>
    <OptionModal title="Which province are you in?" visible={provinceOpen} value={home.province} options={toOptions(PROVINCES)} onChange={pickProvince} onClose={()=>setProvinceOpen(false)}/>
    {filtersOpen?<View style={local.filters}>
      <Field label="Search reports" value={q} onChangeText={setQ} placeholder="Pet type, area or reference"/>
      {home.province&&home.city?<><Text style={s.label}>Near me</Text><View style={local.pills}>
        {home.suburb?<Pill label="My suburb" selected={sameArea(area,home)} onPress={()=>setChosenArea({province:home.province,city:home.city,suburb:home.suburb})}/>:null}
        <Pill label="My city" selected={sameArea(area,{...home,suburb:''})} onPress={()=>setChosenArea({province:home.province,city:home.city,suburb:''})}/>
      </View></>:null}
      <SelectField label="Province" value={province} options={PROVINCES} allLabel="All South Africa" onChange={value=>setChosenArea({...NO_AREA,province:value})}/>
      <SelectField label="City or town" value={city} options={cities} allLabel="All cities" disabled={!province} onChange={value=>setChosenArea({province,city:value,suburb:''})}/>
      <SelectField label="Suburb" value={suburb} options={suburbs} allLabel="All suburbs" disabled={!city} onChange={value=>setChosenArea({province,city,suburb:value})}/>
      <Text style={s.label}>Pet type</Text><View style={local.pills}>{TYPES.map(type=><Pill key={type} label={type} selected={animalType===type} onPress={()=>setAnimalType(type)}/>)}</View>
      <Text style={s.label}>{view==='reunited'?'Reunion date':'Date reported'}</Text><View style={local.pills}>{DATES.map(([value,label])=><Pill key={value} label={label} selected={dateRange===value} onPress={()=>setDateRange(value)}/>)}</View>
      <Button title="Reset filters" kind="secondary" onPress={reset}/>
    </View>:null}
    <Text style={s.muted}>{shown.length} {shown.length===1?singular:plural} · {areaName}</Text>
    {shown.map(report=>{
      const route=view==='found'||report.standaloneFound?'found':view==='sighted'?'sighted':'alert';
      return <AlertCard key={`${route}-${report.id}`} alert={report} onPress={()=>router.push(`/${route}/${report.id}`)}/>;
    })}
    {!shown.length?<View style={local.empty}>
      <MaterialCommunityIcons name={RESULT_ICONS[view]} size={38} color={colors.muted}/>
      <Text style={[s.h2,local.emptyText]}>{filterCount?`No ${plural} match these filters.`:`No ${plural} in ${areaName} right now.`}</Text>
      {filterCount?<Text style={[s.muted,local.emptyText]}>Try a wider area, a longer date range or reset the filters.</Text>:null}
      {!isAll&&matching.length?<Button title={`Show all of South Africa (${matching.length})`} kind="secondary" onPress={()=>setChosenArea(NO_AREA)}/>:null}
    </View>:null}
  </Screen>;
}

const local=StyleSheet.create({
  browseTabs:{flexDirection:'row',borderBottomWidth:1,borderBottomColor:colors.border},browseTab:{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderBottomColor:'transparent'},browseTabSelected:{borderBottomColor:colors.primary},browseTabText:{fontFamily:'Nunito_700Bold',fontSize:15,color:colors.muted},browseTabTextSelected:{color:colors.primary},
  areaRow:{flexDirection:'row',gap:8},areaButton:{flex:1,minHeight:46,paddingHorizontal:6,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,borderWidth:1,borderColor:colors.primary,borderRadius:radius.md,backgroundColor:colors.surface},areaButtonSelected:{backgroundColor:colors.primary},areaText:{flexShrink:1,fontFamily:'Nunito_700Bold',fontSize:14,color:colors.primary},
  pills:{flexDirection:'row',flexWrap:'wrap',gap:8},pill:{paddingHorizontal:13,paddingVertical:8,borderRadius:radius.pill,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface},pillSelected:{borderColor:colors.primary,backgroundColor:colors.primaryLight},pillText:{fontSize:13},pillTextSelected:{color:colors.primary,fontFamily:'Nunito_700Bold'},
  filters:{gap:spacing.md,padding:spacing.lg,borderWidth:1,borderColor:colors.border,borderRadius:radius.lg,backgroundColor:colors.surface},select:{minHeight:52,paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderWidth:1,borderColor:colors.border,borderRadius:radius.sm,backgroundColor:colors.surface},
  backdrop:{flex:1,backgroundColor:'rgba(20,34,49,.42)',justifyContent:'center',padding:spacing.xl},modal:{backgroundColor:colors.surface,borderRadius:radius.lg,padding:spacing.lg,gap:12},option:{minHeight:50,paddingHorizontal:8,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:colors.border},
  empty:{alignItems:'center',padding:spacing.xxl,gap:8,borderRadius:radius.lg,backgroundColor:colors.surfaceMuted},emptyText:{textAlign:'center'},
});
