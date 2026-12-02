import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,FlatList,RefreshControl,StyleSheet,Text,View} from 'react-native';
import {getPublishedTrips,Trip} from '@/lib/trips';
const green='#143B2B',muted='#68756D';
export default function ExploreScreen(){
 const [trips,setTrips]=useState<Trip[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setError('');try{setTrips(await getPublishedTrips())}catch(e){setError(e instanceof Error?e.message:'Could not load trips')}finally{setLoading(false)}},[]);
 useEffect(()=>{load()},[load]);
 return <FlatList style={{backgroundColor:'#F6F7F2'}} contentContainerStyle={{padding:18,paddingTop:24}} data={trips} keyExtractor={x=>x.id}
  refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={green}/>}
  ListHeaderComponent={<View><Text style={s.brand}>NOMADLLER'S TRIBE</Text><Text style={s.kicker}>EXPLORE · CONNECT · BELONG</Text><Text style={s.hero}>More than a trip.{'\n'}A shared story.</Text><Text style={s.sub}>Guided treks and small-group escapes from Bengaluru. Find your people, then find your next adventure.</Text><Text style={s.section}>Find your next experience</Text></View>}
  renderItem={({item})=><View style={s.card}><Text style={s.category}>{item.category.toUpperCase()} · {item.difficulty}</Text><Text style={s.title}>{item.title}</Text><Text style={s.sub}>{item.destination} · {item.duration_label}</Text><Text style={s.price}>{item.starting_price_inr!=null?'₹'+item.starting_price_inr.toLocaleString('en-IN'):'Ask for price'} <Text style={s.small}>/ person</Text></Text></View>}
  ListEmptyComponent={<View style={{padding:28,alignItems:'center'}}>{loading?<ActivityIndicator color={green}/>:<Text style={{color:muted,textAlign:'center'}}>{error||'No published experiences found. Check Supabase configuration and RLS.'}</Text>}</View>}
  ListFooterComponent={<Text style={{textAlign:'center',color:muted,padding:22,fontSize:11}}>Small groups · Guided experiences · Bengaluru departures</Text>}/>;
}
const s=StyleSheet.create({brand:{color:green,fontSize:13,fontWeight:'900',letterSpacing:2},kicker:{color:'#285B43',fontSize:10,fontWeight:'700',letterSpacing:2,marginTop:10},hero:{color:'#18231C',fontSize:34,lineHeight:39,fontWeight:'900',marginTop:15},sub:{color:muted,fontSize:14,lineHeight:21,marginTop:12},section:{color:'#18231C',fontSize:22,fontWeight:'900',marginTop:28,marginBottom:15},card:{backgroundColor:'#fff',borderRadius:16,padding:16,marginBottom:14,borderWidth:1,borderColor:'#E3E8E1'},category:{color:'#285B43',fontSize:10,fontWeight:'800'},title:{color:'#18231C',fontSize:18,fontWeight:'800',marginTop:7},price:{color:green,fontWeight:'900',fontSize:17,marginTop:14},small:{color:muted,fontSize:11,fontWeight:'400'}});
